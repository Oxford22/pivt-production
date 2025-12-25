/**
 * PE Knowledge Graph Integration Hook
 * 
 * Provides easy access to PE Knowledge Graph capabilities for
 * Company X-Ray and Insights Builder components.
 * 
 * Implements the seven transformative PE problems:
 * 1. Deal sourcing relationship mapping
 * 2. Cross-portfolio synergy identification
 * 3. Portfolio performance attribution
 * 4. Management team performance tracking
 * 5. Competitive intelligence
 * 6. Optimal exit timing
 * 7. LP relationship mapping
 */

import { useMemo, useCallback } from 'react';
import {
  usePEKnowledgeGraphStore,
  useFunds,
  usePortfolioCompanies,
  useExecutives,
  useInvestors,
  useDeals,
  useVendors,
  useCovenants,
  useSynergies,
  useRelationships,
  useKGStats,
} from '@/lib/pivt-ontology/pe-kg-store';
import {
  KGEntity,
  KGEntityType,
  KGRelationship,
  PortfolioCompanyEntity,
  ExecutiveEntity,
  SynergyEntity,
  CovenantEntity,
  InvestorEntity,
  VendorEntity,
  PE_QUERY_TEMPLATES,
  createFundEntity,
  createPortfolioCompanyEntity,
  createExecutiveEntity,
  createRelationship,
} from '@/lib/pivt-ontology/pe-knowledge-graph';

// =============================================================================
// TYPES
// =============================================================================

export interface XRayEntity {
  id: string;
  name: string;
  entityType: 'fund' | 'company' | 'geography' | 'product' | 'customer_segment' | 'department';
  level: number;
  metrics: {
    revenue?: number;
    revenueGrowthYoY?: number;
    ebitda?: number;
    ebitdaMargin?: number;
    employeeCount?: number;
    customerCount?: number;
  };
  healthScore: number;
  peScore?: number;
  currency?: string;
  reportingPeriod?: string;
  children?: XRayEntity[];
  // Knowledge graph connections
  synergies?: SynergyEntity[];
  covenants?: CovenantEntity[];
  executives?: ExecutiveEntity[];
  vendors?: VendorEntity[];
}

export interface InsightEntity {
  id: string;
  name: string;
  type: KGEntityType;
  metrics: Record<string, number>;
  relationships: KGRelationship[];
}

export interface SynergyOpportunity {
  id: string;
  type: 'group_purchasing' | 'cross_sell' | 'technology_sharing' | 'talent_sharing';
  companies: PortfolioCompanyEntity[];
  estimatedValue: number;
  confidence: 'high' | 'medium' | 'low';
  description: string;
}

export interface ExitCandidate {
  company: PortfolioCompanyEntity;
  holdingPeriod: number;
  readinessScore: number;
  factors: {
    name: string;
    status: 'ready' | 'warning' | 'not_ready';
    value: string;
  }[];
}

export interface WarmIntroPath {
  target: ExecutiveEntity;
  path: ExecutiveEntity[];
  strength: number;
  connectionType: string;
}

// =============================================================================
// MAIN HOOK
// =============================================================================

export function usePEKnowledgeGraph() {
  const store = usePEKnowledgeGraphStore();
  const funds = useFunds();
  const portfolioCompanies = usePortfolioCompanies();
  const executives = useExecutives();
  const investors = useInvestors();
  const deals = useDeals();
  const vendors = useVendors();
  const covenants = useCovenants();
  const synergies = useSynergies();
  const relationships = useRelationships();
  const stats = useKGStats();

  // ---------------------------------------------------------------------------
  // Company X-Ray Data
  // ---------------------------------------------------------------------------

  /**
   * Convert portfolio companies to X-Ray entity format
   */
  const getXRayData = useCallback((fundId?: string): XRayEntity | null => {
    if (funds.length === 0) return null;

    const fund = fundId ? funds.find(f => f.id === fundId) : funds[0];
    if (!fund) return null;

    // Get companies owned by this fund
    const fundCompanyRels = relationships.filter(
      r => r.sourceId === fund.id && r.type === 'fund_owns_company'
    );
    const companyIds = fundCompanyRels.map(r => r.targetId);
    const fundCompanies = portfolioCompanies.filter(c => companyIds.includes(c.id));

    // Calculate fund-level metrics
    const totalRevenue = fundCompanies.reduce((sum, c) => sum + (c.properties.revenue || 0), 0);
    const totalEbitda = fundCompanies.reduce((sum, c) => sum + (c.properties.ebitda || 0), 0);
    const avgGrowth = fundCompanies.length > 0
      ? fundCompanies.reduce((sum, c) => sum + (c.properties.revenueGrowth || 0), 0) / fundCompanies.length
      : 0;

    // Build X-Ray hierarchy
    const xrayEntity: XRayEntity = {
      id: fund.id,
      name: fund.properties.fundName,
      entityType: 'fund',
      level: 0,
      metrics: {
        revenue: totalRevenue,
        revenueGrowthYoY: avgGrowth,
        ebitda: totalEbitda,
        ebitdaMargin: totalRevenue > 0 ? totalEbitda / totalRevenue : 0,
      },
      healthScore: calculateFundHealthScore(fund, fundCompanies),
      peScore: fund.properties.tvpi ? Math.round(fund.properties.tvpi * 25) : undefined,
      currency: fund.properties.currency,
      reportingPeriod: 'Q4 2024',
      children: fundCompanies.map(company => convertCompanyToXRay(company, 1)),
    };

    return xrayEntity;
  }, [funds, portfolioCompanies, relationships]);

  /**
   * Convert a portfolio company to X-Ray format with nested structure
   */
  const convertCompanyToXRay = useCallback((
    company: PortfolioCompanyEntity,
    level: number
  ): XRayEntity => {
    // Get related entities
    const companyVendors = vendors.filter(v => 
      v.properties.portfolioCompaniesUsing.includes(company.id)
    );
    const companySynergies = synergies.filter(s => 
      s.properties.sourceCompany === company.id || s.properties.targetCompany === company.id
    );
    const companyCovenants = covenants.filter(c => {
      const rels = relationships.filter(r => 
        r.type === 'covenant_applies_to' && r.targetId === company.id
      );
      return rels.some(r => r.sourceId === c.id);
    });

    return {
      id: company.id,
      name: company.properties.companyName,
      entityType: 'company',
      level,
      metrics: {
        revenue: company.properties.revenue,
        revenueGrowthYoY: company.properties.revenueGrowth,
        ebitda: company.properties.ebitda,
        ebitdaMargin: company.properties.ebitdaMargin,
        employeeCount: company.properties.employeeCount,
      },
      healthScore: calculateCompanyHealthScore(company),
      peScore: calculatePEScore(company),
      currency: 'USD',
      reportingPeriod: 'Q4 2024',
      synergies: companySynergies,
      covenants: companyCovenants,
      vendors: companyVendors,
      // Children would be geographies, products, etc. - populated from additional data
      children: [],
    };
  }, [vendors, synergies, covenants, relationships]);

  // ---------------------------------------------------------------------------
  // Insights Builder Data
  // ---------------------------------------------------------------------------

  /**
   * Get entities for Insights Builder selection
   */
  const getInsightEntities = useCallback((): InsightEntity[] => {
    const entities: InsightEntity[] = [];

    // Add portfolio companies
    for (const company of portfolioCompanies) {
      const companyRels = relationships.filter(
        r => r.sourceId === company.id || r.targetId === company.id
      );
      entities.push({
        id: company.id,
        name: company.properties.companyName,
        type: 'portfolio_company',
        metrics: {
          revenue: company.properties.revenue || 0,
          ebitda: company.properties.ebitda || 0,
          ebitdaMargin: company.properties.ebitdaMargin || 0,
          revenueGrowth: company.properties.revenueGrowth || 0,
          employeeCount: company.properties.employeeCount || 0,
        },
        relationships: companyRels,
      });
    }

    // Add funds
    for (const fund of funds) {
      const fundRels = relationships.filter(
        r => r.sourceId === fund.id || r.targetId === fund.id
      );
      entities.push({
        id: fund.id,
        name: fund.properties.fundName,
        type: 'fund',
        metrics: {
          aum: fund.properties.currentSize || 0,
          tvpi: fund.properties.tvpi || 0,
          irr: fund.properties.irr || 0,
          dpi: fund.properties.dpi || 0,
        },
        relationships: fundRels,
      });
    }

    return entities;
  }, [portfolioCompanies, funds, relationships]);

  // ---------------------------------------------------------------------------
  // Seven PE Problems
  // ---------------------------------------------------------------------------

  /**
   * 1. Deal Sourcing - Find warm introduction paths
   */
  const findWarmIntros = useCallback((targetName: string): WarmIntroPath[] => {
    const target = executives.find(e => 
      e.properties.fullName.toLowerCase().includes(targetName.toLowerCase())
    );
    if (!target) return [];

    const paths = store.findWarmIntroPath(target.id);
    if (paths.length === 0) return [];

    return [{
      target,
      path: paths,
      strength: calculatePathStrength(paths),
      connectionType: determineConnectionType(paths),
    }];
  }, [executives, store]);

  /**
   * 2. Cross-Portfolio Synergies
   */
  const detectSynergies = useCallback((): SynergyOpportunity[] => {
    const opportunities: SynergyOpportunity[] = [];

    // Group purchasing opportunities
    const groupPurchasing = store.findGroupPurchasingOpportunities();
    for (const opp of groupPurchasing) {
      opportunities.push({
        id: `gp-${opp.vendor.id}`,
        type: 'group_purchasing',
        companies: opp.companies,
        estimatedValue: opp.savings,
        confidence: opp.savings > 1_000_000 ? 'high' : opp.savings > 500_000 ? 'medium' : 'low',
        description: `${opp.companies.length} companies use ${opp.vendor.properties.vendorName}. Potential savings: ${formatCurrency(opp.savings)}`,
      });
    }

    // Cross-sell opportunities
    const crossSell = store.findCrossSellOpportunities();
    for (const opp of crossSell) {
      opportunities.push({
        id: `cs-${opp.source.id}-${opp.target.id}`,
        type: 'cross_sell',
        companies: [opp.source, opp.target],
        estimatedValue: estimateCrossSellValue(opp.source, opp.target),
        confidence: 'medium',
        description: `${opp.source.properties.companyName} and ${opp.target.properties.companyName} serve the same ${opp.segment} segment`,
      });
    }

    return opportunities.sort((a, b) => b.estimatedValue - a.estimatedValue);
  }, [store]);

  /**
   * 3. Portfolio Performance Attribution
   */
  const getPerformanceAttribution = useCallback((companyId: string) => {
    const company = portfolioCompanies.find(c => c.id === companyId);
    if (!company) return null;

    // Calculate value creation components
    const revenue = company.properties.revenue || 0;
    const ebitda = company.properties.ebitda || 0;
    const ev = company.properties.enterpriseValue || 0;

    return {
      company,
      valueCreation: {
        revenueGrowth: {
          contribution: revenue * (company.properties.revenueGrowth || 0),
          percentage: company.properties.revenueGrowth || 0,
        },
        marginExpansion: {
          contribution: revenue * ((company.properties.ebitdaMargin || 0) - 0.15), // vs 15% baseline
          percentage: (company.properties.ebitdaMargin || 0) - 0.15,
        },
        multipleExpansion: {
          contribution: ev - (ebitda * 8), // vs 8x baseline
          percentage: ev / (ebitda * 8) - 1,
        },
      },
    };
  }, [portfolioCompanies]);

  /**
   * 4. Management Team Tracking
   */
  const getProvenOperators = useCallback((sector?: string): ExecutiveEntity[] => {
    return executives
      .filter(e => {
        if (sector) {
          return e.properties.specializations.some(s => 
            s.toLowerCase().includes(sector.toLowerCase())
          );
        }
        return e.properties.successfulExits > 0;
      })
      .sort((a, b) => b.properties.successfulExits - a.properties.successfulExits);
  }, [executives]);

  /**
   * 5. Competitive Intelligence
   */
  const getCompetitorActivity = useCallback((sectors: string[]) => {
    const competitorDeals = deals.filter(d => {
      // Check if deal is in our sectors
      const company = portfolioCompanies.find(c => c.id === d.properties.targetCompany);
      if (!company) return false;
      return sectors.some(s => 
        company.properties.sector.toLowerCase().includes(s.toLowerCase())
      );
    });

    return competitorDeals.map(d => ({
      deal: d,
      competitors: d.properties.competitors || [],
      competitorBids: d.properties.competitorBids || [],
    }));
  }, [deals, portfolioCompanies]);

  /**
   * 6. Exit Timing
   */
  const getExitCandidates = useCallback((): ExitCandidate[] => {
    const exitReady = store.getExitReadyCompanies();
    
    return exitReady.map(company => {
      const holdingPeriod = calculateHoldingPeriod(company.properties.investmentDate);
      const factors = [
        {
          name: 'Holding Period',
          status: holdingPeriod >= 3 ? 'ready' : holdingPeriod >= 2 ? 'warning' : 'not_ready',
          value: `${holdingPeriod.toFixed(1)} years`,
        },
        {
          name: 'EBITDA Margin',
          status: (company.properties.ebitdaMargin || 0) >= 0.18 ? 'ready' : 
                  (company.properties.ebitdaMargin || 0) >= 0.12 ? 'warning' : 'not_ready',
          value: formatPercent(company.properties.ebitdaMargin || 0),
        },
        {
          name: 'Revenue Growth',
          status: (company.properties.revenueGrowth || 0) >= 0.15 ? 'ready' : 
                  (company.properties.revenueGrowth || 0) >= 0.08 ? 'warning' : 'not_ready',
          value: formatPercent(company.properties.revenueGrowth || 0),
        },
        {
          name: 'Market Conditions',
          status: 'ready', // Would check market data
          value: 'Favorable',
        },
      ];

      const readinessScore = factors.filter(f => f.status === 'ready').length / factors.length * 100;

      return {
        company,
        holdingPeriod,
        readinessScore,
        factors: factors as ExitCandidate['factors'],
      };
    }).sort((a, b) => b.readinessScore - a.readinessScore);
  }, [store]);

  /**
   * 7. LP Relationship Mapping
   */
  const getLPReupCandidates = useCallback((fundId: string): InvestorEntity[] => {
    return store.getLPReupCandidates(fundId);
  }, [store]);

  // ---------------------------------------------------------------------------
  // Covenant Monitoring
  // ---------------------------------------------------------------------------

  const getCovenantStatus = useCallback(() => {
    const breaches = store.checkCovenants();
    const warnings = covenants.filter(c => {
      const headroom = c.properties.headroom || 0;
      return headroom < 10 && c.properties.status !== 'breach';
    });

    return {
      total: covenants.length,
      compliant: covenants.filter(c => c.properties.status === 'compliant').length,
      warning: warnings.length,
      breach: breaches.length,
      breaches,
      warnings,
    };
  }, [covenants, store]);

  // ---------------------------------------------------------------------------
  // Natural Language Queries
  // ---------------------------------------------------------------------------

  const runNaturalLanguageQuery = useCallback((query: string) => {
    // Find matching template
    const template = PE_QUERY_TEMPLATES.find(t => 
      query.toLowerCase().includes(t.category.replace('_', ' '))
    );

    if (template) {
      return {
        template,
        results: store.runQuery(template),
        suggestions: PE_QUERY_TEMPLATES.filter(t => t.category === template.category),
      };
    }

    return {
      template: null,
      results: [],
      suggestions: PE_QUERY_TEMPLATES.slice(0, 5),
    };
  }, [store]);

  // ---------------------------------------------------------------------------
  // Return
  // ---------------------------------------------------------------------------

  return {
    // Data
    funds,
    portfolioCompanies,
    executives,
    investors,
    deals,
    vendors,
    covenants,
    synergies,
    relationships,
    stats,

    // X-Ray
    getXRayData,
    convertCompanyToXRay,

    // Insights Builder
    getInsightEntities,

    // Seven PE Problems
    findWarmIntros,
    detectSynergies,
    getPerformanceAttribution,
    getProvenOperators,
    getCompetitorActivity,
    getExitCandidates,
    getLPReupCandidates,

    // Covenant Monitoring
    getCovenantStatus,

    // Natural Language
    runNaturalLanguageQuery,
    queryTemplates: PE_QUERY_TEMPLATES,

    // Store actions
    addEntity: store.addEntity,
    updateEntity: store.updateEntity,
    deleteEntity: store.deleteEntity,
    addRelationship: store.addRelationship,
    findPath: store.findPath,
    findConnectedEntities: store.findConnectedEntities,
  };
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

function calculateFundHealthScore(fund: any, companies: PortfolioCompanyEntity[]): number {
  if (companies.length === 0) return 50;
  
  const avgCompanyHealth = companies.reduce((sum, c) => sum + calculateCompanyHealthScore(c), 0) / companies.length;
  const tvpiScore = fund.properties.tvpi ? Math.min(fund.properties.tvpi * 25, 100) : 50;
  
  return Math.round((avgCompanyHealth + tvpiScore) / 2);
}

function calculateCompanyHealthScore(company: PortfolioCompanyEntity): number {
  let score = 50;
  
  // Revenue growth contribution (0-25 points)
  const growth = company.properties.revenueGrowth || 0;
  score += Math.min(growth * 100, 25);
  
  // EBITDA margin contribution (0-25 points)
  const margin = company.properties.ebitdaMargin || 0;
  score += Math.min(margin * 100, 25);
  
  return Math.round(Math.min(score, 100));
}

function calculatePEScore(company: PortfolioCompanyEntity): number {
  let score = 0;
  
  // Revenue scale (0-20)
  const revenue = company.properties.revenue || 0;
  if (revenue >= 500_000_000) score += 20;
  else if (revenue >= 100_000_000) score += 15;
  else if (revenue >= 50_000_000) score += 10;
  else score += 5;
  
  // Growth (0-25)
  const growth = company.properties.revenueGrowth || 0;
  if (growth >= 0.25) score += 25;
  else if (growth >= 0.15) score += 20;
  else if (growth >= 0.10) score += 15;
  else if (growth >= 0.05) score += 10;
  else score += 5;
  
  // Margin (0-25)
  const margin = company.properties.ebitdaMargin || 0;
  if (margin >= 0.25) score += 25;
  else if (margin >= 0.18) score += 20;
  else if (margin >= 0.12) score += 15;
  else if (margin >= 0.08) score += 10;
  else score += 5;
  
  // Market position (0-15)
  score += 10; // Default medium position
  
  // Management (0-15)
  score += 10; // Default medium
  
  return score;
}

function calculatePathStrength(path: ExecutiveEntity[]): number {
  if (path.length === 0) return 0;
  if (path.length === 1) return 100;
  if (path.length === 2) return 80;
  if (path.length === 3) return 60;
  return 40;
}

function determineConnectionType(path: ExecutiveEntity[]): string {
  if (path.length === 0) return 'None';
  if (path.length === 1) return 'Direct';
  if (path.length === 2) return 'One degree';
  return `${path.length - 1} degrees`;
}

function estimateCrossSellValue(source: PortfolioCompanyEntity, target: PortfolioCompanyEntity): number {
  // Estimate 5% of smaller company's revenue as cross-sell opportunity
  const smallerRevenue = Math.min(
    source.properties.revenue || 0,
    target.properties.revenue || 0
  );
  return smallerRevenue * 0.05;
}

function calculateHoldingPeriod(investmentDate: string): number {
  const start = new Date(investmentDate);
  const now = new Date();
  return (now.getTime() - start.getTime()) / (365 * 24 * 60 * 60 * 1000);
}

function formatCurrency(value: number): string {
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

// =============================================================================
// EXPORTS
// =============================================================================

export type {
  XRayEntity,
  InsightEntity,
  SynergyOpportunity,
  ExitCandidate,
  WarmIntroPath,
};
