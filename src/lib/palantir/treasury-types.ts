export interface CapitalCall {
  callId: string;
  fundId: string;
  fundName: string;
  totalAmount: number;
  callDate: string;
  dueDate: string;
  purpose: string;
  status: 'draft' | 'simulated' | 'broadcast' | 'in_collection' | 'completed';
  lpAllocations: LPAllocation[];
}

export interface LPAllocation {
  lpId: string;
  lpName: string;
  commitment: number;
  proRataPercentage: number;
  callAmount: number;
  fundingStatus: 'pending' | 'notified' | 'wire_initiated' | 'funded';
  fundedAt?: string;
  wireReference?: string;
}

export interface LimitedPartner {
  lpId: string;
  fundId: string;
  lpName: string;
  commitment: number;
  paidInCapital: number;
  unfundedCommitment: number;
  bankAccountId: string;
  email: string;
}

export interface Fund {
  fundId: string;
  fundName: string;
  totalCommitment: number;
  calledCapital: number;
  uncalledCapital: number;
  lpCount: number;
  vintage: number;
}
