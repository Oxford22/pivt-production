import { useState, useEffect } from 'react';

// Palantir Ontology data binding interfaces
export interface FundData {
  cashBalance: number;
  cashBreakdown: { fundName: string; balance: number }[];
  lastUpdated: string;
}

export interface LoanData {
  activeTapes: number;
  covenantStatus: 'healthy' | 'watch' | 'breach';
  covenantScore: number;
  facilitySummary: { name: string; drawn: number; available: number }[];
}

export interface DistributionData {
  nextPaymentDate: string;
  nextPaymentAmount: number;
  lpCount: number;
  distributionHistory: { date: string; amount: number }[];
}

export interface OntologyDataBindings {
  fund: FundData;
  loan: LoanData;
  distribution: DistributionData;
}

// Mock data for development - ready for Palantir Ontology streaming
const mockFundData: FundData = {
  cashBalance: 847200000,
  cashBreakdown: [
    { fundName: 'Growth Fund IV', balance: 312500000 },
    { fundName: 'Buyout Fund VII', balance: 289700000 },
    { fundName: 'Opportunities III', balance: 156800000 },
    { fundName: 'Co-Invest II', balance: 88200000 },
  ],
  lastUpdated: new Date().toISOString(),
};

const mockLoanData: LoanData = {
  activeTapes: 8,
  covenantStatus: 'healthy',
  covenantScore: 94,
  facilitySummary: [
    { name: 'Revolver A', drawn: 45000000, available: 105000000 },
    { name: 'Term Loan B', drawn: 175000000, available: 25000000 },
  ],
};

const mockDistributionData: DistributionData = {
  nextPaymentDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
  nextPaymentAmount: 28500000,
  lpCount: 47,
  distributionHistory: [
    { date: '2025-09-15', amount: 32000000 },
    { date: '2025-06-15', amount: 28000000 },
    { date: '2025-03-15', amount: 35000000 },
  ],
};

export function useOperationsMetrics() {
  const [fundData, setFundData] = useState<FundData>(mockFundData);
  const [loanData, setLoanData] = useState<LoanData>(mockLoanData);
  const [distributionData, setDistributionData] = useState<DistributionData>(mockDistributionData);
  const [isLoading, setIsLoading] = useState(false);

  // Ready for Palantir Ontology subscription
  // Example binding: object.Fund.cashBalance, object.Loan.covenantStatus
  useEffect(() => {
    // Future: Subscribe to Palantir Ontology streaming updates
    // const subscription = palantirClient.subscribe({
    //   objectTypes: ['Fund', 'Loan', 'Distribution'],
    //   onUpdate: (data) => {
    //     if (data.type === 'Fund') setFundData(data);
    //     if (data.type === 'Loan') setLoanData(data);
    //     if (data.type === 'Distribution') setDistributionData(data);
    //   }
    // });
    // return () => subscription.unsubscribe();
  }, []);

  return {
    fundData,
    loanData,
    distributionData,
    isLoading,
    // Expose setters for real-time updates
    setFundData,
    setLoanData,
    setDistributionData,
  };
}
