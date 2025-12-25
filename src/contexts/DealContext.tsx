import React, { createContext, useContext, useState, useEffect } from 'react';
import { DEMO_DEALS, type DemoDeal } from '@/data/realMnADemoData';
import { supabase } from '@/integrations/supabase/client';

// Extended deal type that can be either demo or real
export interface UnifiedDeal extends DemoDeal {
  isDemo: boolean;
  dbId?: string; // Original database ID for real deals
}

interface DealContextType {
  deals: UnifiedDeal[];
  demoDeals: UnifiedDeal[];
  realDeals: UnifiedDeal[];
  selectedDeal: UnifiedDeal | null;
  setSelectedDeal: (deal: UnifiedDeal) => void;
  isLoading: boolean;
  refetchDeals: () => Promise<void>;
}

const DealContext = createContext<DealContextType | undefined>(undefined);

// Convert demo deals to unified format
const convertDemoDeals = (): UnifiedDeal[] => {
  return DEMO_DEALS.map(deal => ({
    ...deal,
    isDemo: true,
  }));
};

// Convert database deal to unified format
const convertDbDeal = (dbDeal: any): UnifiedDeal => {
  const statusMap: Record<string, DemoDeal['status']> = {
    'draft': 'drafting',
    'active': 'closing',
    'closed': 'completed',
    'cancelled': 'terminated',
  };

  return {
    id: `db-${dbDeal.id}`,
    dbId: dbDeal.id,
    name: dbDeal.name,
    codeName: dbDeal.name,
    consideration: dbDeal.total_consideration || 0,
    perSharePrice: dbDeal.per_share_price || 0,
    closingDate: dbDeal.closing_date,
    announcedDate: dbDeal.created_at,
    escrowPercentage: dbDeal.escrow_percentage || 10,
    escrowPeriodMonths: dbDeal.escrow_period_months || 18,
    status: statusMap[dbDeal.status] || 'diligence',
    dealType: dbDeal.deal_type || 'acquisition',
    buyerName: dbDeal.buyer_name || 'TBD',
    targetCompany: dbDeal.target_company || dbDeal.name,
    sector: 'Technology',
    totalRecipients: dbDeal.recipient_count || 0,
    documentsUploaded: dbDeal.document_count || 0,
    discrepanciesFound: dbDeal.discrepancy_count || 0,
    criticalBlockers: 0,
    readyToPayPercent: 0,
    advisors: [],
    timeline: [],
    keyTerms: {
      purchasePrice: dbDeal.total_consideration || 0,
      cashComponent: dbDeal.total_consideration || 0,
      stockComponent: 0,
      regulatoryApprovals: [],
      materialConditions: [],
    },
    isDemo: false,
  };
};

export function DealProvider({ children }: { children: React.ReactNode }) {
  const [demoDeals] = useState<UnifiedDeal[]>(convertDemoDeals());
  const [realDeals, setRealDeals] = useState<UnifiedDeal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDeal, setSelectedDealState] = useState<UnifiedDeal | null>(null);

  const fetchRealDeals = async () => {
    try {
      // Fetch deals with recipient/document counts
      const { data: dealsData, error } = await supabase
        .from('deals')
        .select(`
          *,
          recipients:recipients(count),
          documents:deal_documents(count),
          discrepancies:deal_discrepancies(count)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching deals:', error);
        return;
      }

      if (dealsData) {
        const converted = dealsData.map(deal => convertDbDeal({
          ...deal,
          recipient_count: deal.recipients?.[0]?.count || 0,
          document_count: deal.documents?.[0]?.count || 0,
          discrepancy_count: deal.discrepancies?.[0]?.count || 0,
        }));
        setRealDeals(converted);
      }
    } catch (err) {
      console.error('Failed to fetch deals:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchRealDeals();
  }, []);

  // Set initial selected deal from localStorage or default
  useEffect(() => {
    if (isLoading) return;
    
    const allDeals = [...realDeals, ...demoDeals];
    const stored = localStorage.getItem('pivt-selected-deal');
    
    if (stored) {
      const parsed = JSON.parse(stored);
      const found = allDeals.find(d => d.id === parsed.id);
      if (found) {
        setSelectedDealState(found);
        return;
      }
    }
    
    // Default to first real deal, or first demo deal
    if (realDeals.length > 0) {
      setSelectedDealState(realDeals[0]);
    } else if (demoDeals.length > 0) {
      setSelectedDealState(demoDeals[0]);
    }
  }, [isLoading, realDeals, demoDeals]);

  const setSelectedDeal = (deal: UnifiedDeal) => {
    setSelectedDealState(deal);
    localStorage.setItem('pivt-selected-deal', JSON.stringify({ id: deal.id }));
  };

  const allDeals = [...realDeals, ...demoDeals];

  return (
    <DealContext.Provider value={{ 
      deals: allDeals, 
      demoDeals,
      realDeals,
      selectedDeal, 
      setSelectedDeal,
      isLoading,
      refetchDeals: fetchRealDeals,
    }}>
      {children}
    </DealContext.Provider>
  );
}

export function useDeal() {
  const context = useContext(DealContext);
  if (!context) {
    throw new Error('useDeal must be used within DealProvider');
  }
  return context;
}
