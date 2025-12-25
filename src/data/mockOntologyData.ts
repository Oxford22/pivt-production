import { Node, Edge } from '@xyflow/react';

// ================== M&A Mode: Deal Network ==================

export const maDealNodes: Node[] = [
  // Target Companies
  { 
    id: 'target-1', 
    type: 'targetCompany', 
    position: { x: 400, y: 200 },
    data: { name: 'Acme Corp', valuation: '$125M', sector: 'SaaS', risk: 'Medium' }
  },
  { 
    id: 'target-2', 
    type: 'targetCompany', 
    position: { x: 400, y: 450 },
    data: { name: 'TechFlow Systems', valuation: '$85M', sector: 'FinTech', risk: 'High' }
  },
  
  // Investors
  { 
    id: 'investor-1', 
    type: 'investor', 
    position: { x: 50, y: 100 },
    data: { name: 'Sequoia Capital', stake: '15%', type: 'VC', boardSeat: true }
  },
  { 
    id: 'investor-2', 
    type: 'investor', 
    position: { x: 50, y: 300 },
    data: { name: 'a16z', stake: '12%', type: 'VC', boardSeat: true }
  },
  { 
    id: 'investor-3', 
    type: 'investor', 
    position: { x: 50, y: 500 },
    data: { name: 'Tiger Global', stake: '8%', type: 'Crossover' }
  },
  
  // Founders
  { 
    id: 'founder-1', 
    type: 'founder', 
    position: { x: 750, y: 100 },
    data: { name: 'Sarah Chen', shares: '2.5M', role: 'CEO', vesting: '18mo' }
  },
  { 
    id: 'founder-2', 
    type: 'founder', 
    position: { x: 750, y: 300 },
    data: { name: 'Mike Rodriguez', shares: '1.8M', role: 'CTO', vesting: '24mo' }
  },
  { 
    id: 'founder-3', 
    type: 'founder', 
    position: { x: 750, y: 500 },
    data: { name: 'Emily Park', shares: '1.2M', role: 'COO' }
  },
  
  // Risk Alerts
  { 
    id: 'risk-1', 
    type: 'riskAlert', 
    position: { x: 400, y: 650 },
    data: { type: 'IP Litigation', severity: 'High', amount: '$5M' }
  },
  { 
    id: 'risk-2', 
    type: 'riskAlert', 
    position: { x: 600, y: 650 },
    data: { type: 'Key Person Risk', severity: 'Medium' }
  },
];

export const maDealEdges: Edge[] = [
  // Investor -> Target (cap_table)
  { id: 'e-inv1-t1', source: 'investor-1', target: 'target-1', type: 'labeled', data: { label: 'cap_table' } },
  { id: 'e-inv2-t1', source: 'investor-2', target: 'target-1', type: 'labeled', data: { label: 'cap_table' } },
  { id: 'e-inv1-t2', source: 'investor-1', target: 'target-2', type: 'labeled', data: { label: 'cap_table' } },
  { id: 'e-inv3-t2', source: 'investor-3', target: 'target-2', type: 'labeled', data: { label: 'cap_table' } },
  
  // Founder -> Target (founded)
  { id: 'e-f1-t1', source: 'target-1', target: 'founder-1', type: 'labeled', data: { label: 'founded' } },
  { id: 'e-f2-t1', source: 'target-1', target: 'founder-2', type: 'labeled', data: { label: 'founded' } },
  { id: 'e-f3-t2', source: 'target-2', target: 'founder-3', type: 'labeled', data: { label: 'founded' } },
  
  // Risk -> Target (affects)
  { id: 'e-r1-t2', source: 'risk-1', target: 'target-2', type: 'risk', data: { label: 'affects' } },
  { id: 'e-r2-t1', source: 'risk-2', target: 'target-1', type: 'risk', data: { label: 'affects' } },
];

// ================== Treasury Mode: Cash Flow ==================

export const treasuryNodes: Node[] = [
  // Funds
  { 
    id: 'fund-1', 
    type: 'fund', 
    position: { x: 400, y: 300 },
    data: { name: 'Summit Credit Opps II', aum: '$850M', vintage: '2023', strategy: 'Direct Lending' }
  },
  { 
    id: 'fund-2', 
    type: 'fund', 
    position: { x: 400, y: 600 },
    data: { name: 'Summit Credit Opps I', aum: '$450M', vintage: '2020', strategy: 'Direct Lending' }
  },
  
  // LPs
  { 
    id: 'lp-1', 
    type: 'lp', 
    position: { x: 50, y: 100 },
    data: { name: 'CalPERS', commitment: '$150M', called: '$112M', funded: true }
  },
  { 
    id: 'lp-2', 
    type: 'lp', 
    position: { x: 50, y: 300 },
    data: { name: 'Texas Teachers', commitment: '$100M', called: '$75M', funded: true }
  },
  { 
    id: 'lp-3', 
    type: 'lp', 
    position: { x: 50, y: 500 },
    data: { name: 'Harvard MC', commitment: '$75M', called: '$56M', funded: true }
  },
  { 
    id: 'lp-4', 
    type: 'lp', 
    position: { x: 50, y: 700 },
    data: { name: 'ADIA', commitment: '$200M', called: '$150M', overdue: true }
  },
  
  // Capital Calls
  { 
    id: 'call-1', 
    type: 'capitalCall', 
    position: { x: 220, y: 200 },
    data: { amount: '$25M', dueDate: 'Dec 20', status: 'Pending' }
  },
  { 
    id: 'call-2', 
    type: 'capitalCall', 
    position: { x: 220, y: 400 },
    data: { amount: '$18M', dueDate: 'Dec 15', status: 'Funded' }
  },
  { 
    id: 'call-3', 
    type: 'capitalCall', 
    position: { x: 220, y: 600 },
    data: { amount: '$50M', dueDate: 'Dec 1', status: 'Overdue' }
  },
  
  // Bank Accounts
  { 
    id: 'bank-1', 
    type: 'bankAccount', 
    position: { x: 700, y: 200 },
    data: { bank: 'JPMorgan Chase', balance: '$45.2M', lastFour: '4521', type: 'Operating' }
  },
  { 
    id: 'bank-2', 
    type: 'bankAccount', 
    position: { x: 700, y: 400 },
    data: { bank: 'Bank of America', balance: '$12.8M', lastFour: '8834', type: 'Escrow' }
  },
  { 
    id: 'bank-3', 
    type: 'bankAccount', 
    position: { x: 700, y: 600 },
    data: { bank: 'State Street', balance: '$125.5M', lastFour: '2291', type: 'Custody' }
  },
];

export const treasuryEdges: Edge[] = [
  // LP -> Capital Call -> Fund (committed_by)
  { id: 'e-lp1-c1', source: 'lp-1', target: 'call-1', type: 'moneyFlow', data: { label: 'committed' } },
  { id: 'e-lp2-c2', source: 'lp-2', target: 'call-2', type: 'moneyFlow', data: { label: 'committed' } },
  { id: 'e-lp3-f1', source: 'lp-3', target: 'fund-1', type: 'moneyFlow', data: { label: 'invested_in' } },
  { id: 'e-lp4-c3', source: 'lp-4', target: 'call-3', type: 'risk', data: { label: 'OVERDUE' } },
  
  // Capital Call -> Fund
  { id: 'e-c1-f1', source: 'call-1', target: 'fund-1', type: 'moneyFlow', data: { label: 'funds' } },
  { id: 'e-c2-f1', source: 'call-2', target: 'fund-1', type: 'moneyFlow', data: { label: 'funds' } },
  { id: 'e-c3-f2', source: 'call-3', target: 'fund-2', type: 'labeled', data: { label: 'funds' } },
  
  // Fund -> Bank Account (banks_at)
  { id: 'e-f1-b1', source: 'fund-1', target: 'bank-1', type: 'moneyFlow', data: { label: 'banks_at' } },
  { id: 'e-f1-b2', source: 'fund-1', target: 'bank-2', type: 'labeled', data: { label: 'escrow_at' } },
  { id: 'e-f2-b3', source: 'fund-2', target: 'bank-3', type: 'moneyFlow', data: { label: 'custody_at' } },
];

// Helper to get data by mode
export const getOntologyData = (mode: 'ma' | 'treasury') => {
  switch (mode) {
    case 'ma':
      return { nodes: maDealNodes, edges: maDealEdges };
    case 'treasury':
      return { nodes: treasuryNodes, edges: treasuryEdges };
    default:
      return { nodes: [], edges: [] };
  }
};
