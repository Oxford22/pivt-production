// Demo Mode Type Definitions

export interface DemoFund {
  id: string;
  name: string;
  aum: number;
  strategy: string;
  vintage: number;
  status: 'Active' | 'Closed' | 'Fundraising';
}

export interface DemoLP {
  id: string;
  name: string;
  commitment: number;
  funded: number;
  tier: 1 | 2 | 'excluded';
  advanceRate: number;
  fundingStatus?: 'funded' | 'pending' | 'overdue';
}

export interface DemoCovenant {
  name: string;
  type: 'leverage' | 'coverage' | 'liquidity' | 'fixed_charge';
  current: number;
  limit: number;
  unit: 'ratio' | 'currency' | 'percentage';
  trend: 'improving' | 'stable' | 'deteriorating';
  history: number[];
  headroom?: number;
}

export interface DemoFacility {
  type: string;
  amount: number;
  outstanding: number;
  maturityDate: string;
  availableCapacity?: number;
}

export interface DemoBorrower {
  id: string;
  name: string;
  sector: string;
  facility: DemoFacility;
  covenants: Record<string, DemoCovenant>;
  status: 'compliant' | 'warning' | 'breach';
  healthScore: number;
  trend?: 'improving' | 'stable' | 'deteriorating';
  hasWireChangeAlert?: boolean;
  waiverStatus?: 'none' | 'pending' | 'granted' | 'expired';
  waiverValidThrough?: string;
  alerts?: DemoAlert[];
}

export interface DemoAlert {
  type: 'velocity' | 'threshold' | 'trend' | 'breach';
  title: string;
  message: string;
  recommendation: string;
}

export interface DemoDrawdown {
  id: string;
  borrowerId: string;
  borrowerName: string;
  amount: number;
  purpose: string;
  status: 'submitted' | 'verifying' | 'compliance' | 'approval' | 'executing' | 'blocked';
  hasWireChange?: boolean;
  blockReason?: string;
  submittedAt: string;
  riskScore: number;
}

export interface DemoCapitalCall {
  id: string;
  callNumber: string;
  amount: number;
  dueDate: string;
  fundedPercent: number;
  purpose: string;
  lpStatuses: {
    lpId: string;
    lpName: string;
    amount: number;
    status: 'funded' | 'pending' | 'overdue';
    fundedAt?: string;
  }[];
}

export interface DemoScenario {
  id: string;
  name: string;
  description: string;
  path: string;
  highlightElement?: string;
  category: 'fraud' | 'compliance' | 'capital';
}

export interface DemoTourStep {
  id: string;
  title: string;
  description: string;
  path: string;
  duration: number; // seconds
  highlightSelector?: string;
  action?: () => void;
}
