// PIVT 2.0 Closing Operating System - Mock Data
// 3 sample deals demonstrating the system's capabilities

export interface MockDeal {
  id: string;
  name: string;
  codename: string;
  totalConsideration: number;
  status: 'active' | 'closing' | 'complete';
  recipientCount: number;
  blockerCount: number;
  closingDate: string;
  buyerName: string;
  sellerName: string;
  progress: number;
}

export interface MockParty {
  id: string;
  dealId: string;
  name: string;
  type: 'buyer' | 'seller' | 'investor' | 'counsel' | 'escrow_agent' | 'company' | 'spv';
  role: string;
  email: string;
  firm?: string;
  status: 'active' | 'pending' | 'blocked';
}

export interface MockInsight {
  id: string;
  dealId: string;
  type: 'blocker' | 'warning' | 'info' | 'success';
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  sourceSystem: string;
  causalChain: { description: string; systemSource?: string }[];
  affectedEntities: string[];
  recommendedActions: { label: string; type: 'primary' | 'secondary' }[];
  timestamp: Date;
  status: 'new' | 'acknowledged' | 'resolved';
}

export interface MockPayment {
  id: string;
  dealId: string;
  recipient: string;
  entity: string;
  amount: number;
  status: 'ready' | 'pending_docs' | 'blocked' | 'complete';
  blockers: { type: string; description: string; severity: 'critical' | 'warning' }[];
  shareClass: string;
  shares: number;
  preference: string;
  grossAmount: number;
  withholding: number;
  netAmount: number;
}

export interface MockMilestone {
  id: string;
  dealId: string;
  type: 'document' | 'payment' | 'compliance' | 'signature' | 'closing';
  status: 'completed' | 'in_progress' | 'pending' | 'blocked';
  label: string;
  date: string;
  party?: string;
}

export interface MockGraphNode {
  id: string;
  dealId: string;
  type: 'buyer' | 'seller' | 'investor' | 'counsel' | 'escrow_agent' | 'company' | 'spv' | 'bank_account' | 'document' | 'asset';
  label: string;
  status: 'active' | 'pending' | 'blocked' | 'complete';
  data: Record<string, unknown>;
}

export interface MockGraphEdge {
  id: string;
  dealId: string;
  source: string;
  target: string;
  type: 'ownership' | 'payment_pending' | 'payment_blocked' | 'payment_complete' | 'approval_required' | 'document_dependency';
  label?: string;
  amount?: number;
}

// Sample Deals
export const mockDeals: MockDeal[] = [
  {
    id: 'deal-titan',
    name: 'Titan Acquisition',
    codename: 'Project Titan',
    totalConsideration: 125000000,
    status: 'active',
    recipientCount: 47,
    blockerCount: 3,
    closingDate: '2025-01-15',
    buyerName: 'Apex Capital Partners',
    sellerName: 'Titan Industries Inc.',
    progress: 72
  },
  {
    id: 'deal-atlas',
    name: 'Atlas Series C',
    codename: 'Project Atlas',
    totalConsideration: 50000000,
    status: 'closing',
    recipientCount: 12,
    blockerCount: 0,
    closingDate: '2024-12-20',
    buyerName: 'Growth Ventures LLC',
    sellerName: 'Atlas Technologies',
    progress: 95
  },
  {
    id: 'deal-mercury',
    name: 'Mercury Merger',
    codename: 'Project Mercury',
    totalConsideration: 200000000,
    status: 'active',
    recipientCount: 156,
    blockerCount: 8,
    closingDate: '2025-02-28',
    buyerName: 'Global Holdings Corp',
    sellerName: 'Mercury Systems Inc.',
    progress: 45
  }
];

// Sample Parties
export const mockParties: MockParty[] = [
  // Project Titan
  { id: 'party-1', dealId: 'deal-titan', name: 'Apex Capital Partners', type: 'buyer', role: 'Acquirer', email: 'deals@apexcapital.com', status: 'active' },
  { id: 'party-2', dealId: 'deal-titan', name: 'Titan Industries Inc.', type: 'seller', role: 'Target Company', email: 'corporate@titan.com', status: 'active' },
  { id: 'party-3', dealId: 'deal-titan', name: 'Acme Ventures', type: 'investor', role: 'Series A Lead', email: 'ops@acmevc.com', firm: 'Acme Ventures', status: 'blocked' },
  { id: 'party-4', dealId: 'deal-titan', name: 'Sarah Chen', type: 'investor', role: 'Founder/CEO', email: 'sarah@titan.com', status: 'active' },
  { id: 'party-5', dealId: 'deal-titan', name: 'Kirkland & Ellis', type: 'counsel', role: 'Buyer Counsel', email: 'manda@kirkland.com', firm: 'Kirkland & Ellis LLP', status: 'active' },
  { id: 'party-6', dealId: 'deal-titan', name: 'Wilson Sonsini', type: 'counsel', role: 'Seller Counsel', email: 'deals@wsgr.com', firm: 'Wilson Sonsini Goodrich & Rosati', status: 'active' },
  { id: 'party-7', dealId: 'deal-titan', name: 'JPMorgan Escrow Services', type: 'escrow_agent', role: 'Escrow Agent', email: 'escrow@jpmorgan.com', firm: 'JPMorgan Chase', status: 'pending' },
  
  // Project Atlas
  { id: 'party-8', dealId: 'deal-atlas', name: 'Growth Ventures LLC', type: 'buyer', role: 'Lead Investor', email: 'invest@growthvc.com', status: 'active' },
  { id: 'party-9', dealId: 'deal-atlas', name: 'Atlas Technologies', type: 'company', role: 'Issuer', email: 'finance@atlas.io', status: 'active' },
  { id: 'party-10', dealId: 'deal-atlas', name: 'Michael Torres', type: 'investor', role: 'Founder/CTO', email: 'michael@atlas.io', status: 'active' },
  
  // Project Mercury
  { id: 'party-11', dealId: 'deal-mercury', name: 'Global Holdings Corp', type: 'buyer', role: 'Acquirer', email: 'corp@globalholdings.com', status: 'active' },
  { id: 'party-12', dealId: 'deal-mercury', name: 'Mercury Systems Inc.', type: 'seller', role: 'Target Company', email: 'legal@mercury.com', status: 'active' },
  { id: 'party-13', dealId: 'deal-mercury', name: 'Latham & Watkins', type: 'counsel', role: 'Buyer Counsel', email: 'manda@lw.com', firm: 'Latham & Watkins LLP', status: 'active' },
];

// Sample Intelligence Insights
export const mockInsights: MockInsight[] = [
  // Project Titan - 3 blockers
  {
    id: 'insight-1',
    dealId: 'deal-titan',
    type: 'blocker',
    severity: 'critical',
    title: 'Payment to Acme Ventures ($2.4M): Blocked',
    description: 'W-8BEN-E expires in 3 days. Tax documentation must be renewed before wire can be initiated.',
    sourceSystem: 'Carta',
    causalChain: [
      { description: 'W-8BEN-E expires in 3 days', systemSource: 'Tax Docs' },
      { description: 'Party changed addresses last month', systemSource: 'Carta' },
      { description: 'Address update not synced from Carta', systemSource: 'Integration' }
    ],
    affectedEntities: ['party-3'],
    recommendedActions: [
      { label: 'Request Updated W-8', type: 'primary' },
      { label: 'Sync from Carta', type: 'secondary' }
    ],
    timestamp: new Date(Date.now() - 120000),
    status: 'new'
  },
  {
    id: 'insight-2',
    dealId: 'deal-titan',
    type: 'blocker',
    severity: 'high',
    title: 'Waterfall Discrepancy Detected',
    description: 'Side letter specifies 1.25x liquidation preference, but model shows 1x for Series A investors.',
    sourceSystem: 'Documents',
    causalChain: [
      { description: 'Model shows 1x liquidation preference', systemSource: 'Waterfall' },
      { description: 'Side letter specifies 1.25x for this investor', systemSource: 'Documents' },
      { description: 'Side letter uploaded but not parsed', systemSource: 'AI Parser' }
    ],
    affectedEntities: ['party-3'],
    recommendedActions: [
      { label: 'Flag to Counsel', type: 'primary' },
      { label: 'Recalculate Waterfall', type: 'secondary' }
    ],
    timestamp: new Date(Date.now() - 3600000),
    status: 'new'
  },
  {
    id: 'insight-3',
    dealId: 'deal-titan',
    type: 'blocker',
    severity: 'medium',
    title: 'Missing Signature: Joinder Agreement',
    description: 'JPMorgan Escrow Services has not signed the Joinder Agreement required for escrow release.',
    sourceSystem: 'DocuSign',
    causalChain: [
      { description: 'Escrow release blocked pending signature', systemSource: 'Escrow' },
      { description: 'Joinder Agreement sent 5 days ago', systemSource: 'DocuSign' },
      { description: 'No response from escrow agent', systemSource: 'Email' }
    ],
    affectedEntities: ['party-7'],
    recommendedActions: [
      { label: 'Send Reminder', type: 'primary' },
      { label: 'Call Escrow Agent', type: 'secondary' }
    ],
    timestamp: new Date(Date.now() - 86400000),
    status: 'acknowledged'
  },
  {
    id: 'insight-4',
    dealId: 'deal-titan',
    type: 'warning',
    severity: 'medium',
    title: 'Bank Account Verification Pending',
    description: 'Sarah Chen\'s bank account has not been verified via Plaid. Manual wire instructions on file.',
    sourceSystem: 'Plaid',
    causalChain: [
      { description: 'Plaid verification not completed', systemSource: 'Plaid' },
      { description: 'Manual wire instructions provided', systemSource: 'Manual' }
    ],
    affectedEntities: ['party-4'],
    recommendedActions: [
      { label: 'Request Plaid Link', type: 'primary' }
    ],
    timestamp: new Date(Date.now() - 172800000),
    status: 'new'
  },
  {
    id: 'insight-5',
    dealId: 'deal-titan',
    type: 'success',
    severity: 'low',
    title: 'KYC Verification Complete',
    description: 'All 47 recipients have passed KYC verification. Ready for compliance sign-off.',
    sourceSystem: 'Alloy',
    causalChain: [],
    affectedEntities: [],
    recommendedActions: [
      { label: 'Request Sign-off', type: 'primary' }
    ],
    timestamp: new Date(Date.now() - 259200000),
    status: 'resolved'
  },
  
  // Project Mercury - 8 blockers
  {
    id: 'insight-6',
    dealId: 'deal-mercury',
    type: 'blocker',
    severity: 'critical',
    title: 'HSR Filing Approval Pending',
    description: 'Hart-Scott-Rodino waiting period has not expired. Estimated clearance: 2025-01-30.',
    sourceSystem: 'Compliance',
    causalChain: [
      { description: 'HSR filing submitted 2024-12-01', systemSource: 'Legal' },
      { description: 'Second request issued 2024-12-10', systemSource: 'FTC' }
    ],
    affectedEntities: ['party-11', 'party-12'],
    recommendedActions: [
      { label: 'Check FTC Status', type: 'primary' },
      { label: 'Contact Counsel', type: 'secondary' }
    ],
    timestamp: new Date(Date.now() - 60000),
    status: 'new'
  },
  {
    id: 'insight-7',
    dealId: 'deal-mercury',
    type: 'blocker',
    severity: 'critical',
    title: 'OFAC Match Detected',
    description: 'Recipient "International Holdings Ltd" flagged for potential OFAC SDN list match.',
    sourceSystem: 'OFAC',
    causalChain: [
      { description: 'Name match score: 87%', systemSource: 'OFAC Screening' },
      { description: 'Entity registered in Cyprus', systemSource: 'KYC' }
    ],
    affectedEntities: [],
    recommendedActions: [
      { label: 'Review Match', type: 'primary' },
      { label: 'Escalate to Compliance', type: 'primary' }
    ],
    timestamp: new Date(Date.now() - 300000),
    status: 'new'
  }
];

// Sample Payments (Waterfall)
export const mockPayments: MockPayment[] = [
  // Project Titan
  { id: 'pay-1', dealId: 'deal-titan', recipient: 'Acme Ventures', entity: 'Acme Ventures LP', amount: 2400000, status: 'blocked', blockers: [{ type: 'kyc', description: 'W-8BEN-E expires in 3 days', severity: 'critical' }], shareClass: 'Series A', shares: 1000000, preference: '1.25x', grossAmount: 2500000, withholding: 100000, netAmount: 2400000 },
  { id: 'pay-2', dealId: 'deal-titan', recipient: 'Sarah Chen', entity: 'Sarah Chen', amount: 15750000, status: 'pending_docs', blockers: [{ type: 'bank', description: 'Bank verification pending', severity: 'warning' }], shareClass: 'Common', shares: 5000000, preference: '-', grossAmount: 17500000, withholding: 1750000, netAmount: 15750000 },
  { id: 'pay-3', dealId: 'deal-titan', recipient: 'Michael Wong', entity: 'Michael Wong', amount: 8925000, status: 'ready', blockers: [], shareClass: 'Common', shares: 3000000, preference: '-', grossAmount: 10500000, withholding: 1575000, netAmount: 8925000 },
  { id: 'pay-4', dealId: 'deal-titan', recipient: 'Beta Capital', entity: 'Beta Capital Fund II', amount: 5100000, status: 'ready', blockers: [], shareClass: 'Series B', shares: 1500000, preference: '1x', grossAmount: 6000000, withholding: 900000, netAmount: 5100000 },
  { id: 'pay-5', dealId: 'deal-titan', recipient: 'Early Angels LLC', entity: 'Early Angels LLC', amount: 1700000, status: 'complete', blockers: [], shareClass: 'Seed', shares: 500000, preference: '1x', grossAmount: 2000000, withholding: 300000, netAmount: 1700000 },
  
  // Project Atlas
  { id: 'pay-6', dealId: 'deal-atlas', recipient: 'Michael Torres', entity: 'Michael Torres', amount: 12750000, status: 'ready', blockers: [], shareClass: 'Common', shares: 4000000, preference: '-', grossAmount: 15000000, withholding: 2250000, netAmount: 12750000 },
  { id: 'pay-7', dealId: 'deal-atlas', recipient: 'Seed Fund I', entity: 'Seed Fund I LP', amount: 4250000, status: 'ready', blockers: [], shareClass: 'Seed', shares: 1250000, preference: '1x', grossAmount: 5000000, withholding: 750000, netAmount: 4250000 },
  
  // Project Mercury
  { id: 'pay-8', dealId: 'deal-mercury', recipient: 'International Holdings', entity: 'International Holdings Ltd', amount: 8500000, status: 'blocked', blockers: [{ type: 'compliance', description: 'OFAC match pending review', severity: 'critical' }], shareClass: 'Series C', shares: 2500000, preference: '1x', grossAmount: 10000000, withholding: 1500000, netAmount: 8500000 },
];

// Sample Timeline Milestones
export const mockMilestones: MockMilestone[] = [
  // Project Titan
  { id: 'ms-1', dealId: 'deal-titan', type: 'document', status: 'completed', label: 'LOI Executed', date: '2024-10-15' },
  { id: 'ms-2', dealId: 'deal-titan', type: 'document', status: 'completed', label: 'Due Diligence Complete', date: '2024-11-20' },
  { id: 'ms-3', dealId: 'deal-titan', type: 'document', status: 'completed', label: 'SPA Signed', date: '2024-12-01' },
  { id: 'ms-4', dealId: 'deal-titan', type: 'compliance', status: 'completed', label: 'KYC Verification', date: '2024-12-05' },
  { id: 'ms-5', dealId: 'deal-titan', type: 'signature', status: 'in_progress', label: 'Escrow Agreement', date: '2024-12-12', party: 'JPMorgan Escrow' },
  { id: 'ms-6', dealId: 'deal-titan', type: 'payment', status: 'pending', label: 'Wire Initiation', date: '2025-01-10' },
  { id: 'ms-7', dealId: 'deal-titan', type: 'closing', status: 'pending', label: 'Deal Close', date: '2025-01-15' },
  
  // Project Atlas
  { id: 'ms-8', dealId: 'deal-atlas', type: 'document', status: 'completed', label: 'Term Sheet Signed', date: '2024-11-01' },
  { id: 'ms-9', dealId: 'deal-atlas', type: 'compliance', status: 'completed', label: 'KYC Complete', date: '2024-11-15' },
  { id: 'ms-10', dealId: 'deal-atlas', type: 'signature', status: 'completed', label: 'All Docs Signed', date: '2024-12-10' },
  { id: 'ms-11', dealId: 'deal-atlas', type: 'payment', status: 'in_progress', label: 'Wire Initiation', date: '2024-12-18' },
  { id: 'ms-12', dealId: 'deal-atlas', type: 'closing', status: 'pending', label: 'Deal Close', date: '2024-12-20' },
  
  // Project Mercury
  { id: 'ms-13', dealId: 'deal-mercury', type: 'document', status: 'completed', label: 'LOI Executed', date: '2024-09-01' },
  { id: 'ms-14', dealId: 'deal-mercury', type: 'compliance', status: 'blocked', label: 'HSR Filing', date: '2024-12-01' },
  { id: 'ms-15', dealId: 'deal-mercury', type: 'document', status: 'in_progress', label: 'SPA Negotiation', date: '2025-01-15' },
  { id: 'ms-16', dealId: 'deal-mercury', type: 'closing', status: 'pending', label: 'Deal Close', date: '2025-02-28' },
];

// Sample Graph Nodes
export const mockGraphNodes: MockGraphNode[] = [
  // Project Titan
  { id: 'node-titan-buyer', dealId: 'deal-titan', type: 'buyer', label: 'Apex Capital', status: 'active', data: { amount: 125000000 } },
  { id: 'node-titan-seller', dealId: 'deal-titan', type: 'company', label: 'Titan Industries', status: 'active', data: { shares: 10000000 } },
  { id: 'node-titan-inv1', dealId: 'deal-titan', type: 'investor', label: 'Acme Ventures', status: 'blocked', data: { shares: 1000000, payout: 2400000 } },
  { id: 'node-titan-inv2', dealId: 'deal-titan', type: 'investor', label: 'Sarah Chen', status: 'pending', data: { shares: 5000000, payout: 15750000 } },
  { id: 'node-titan-inv3', dealId: 'deal-titan', type: 'investor', label: 'Michael Wong', status: 'active', data: { shares: 3000000, payout: 8925000 } },
  { id: 'node-titan-counsel1', dealId: 'deal-titan', type: 'counsel', label: 'Kirkland & Ellis', status: 'active', data: { role: 'Buyer Counsel' } },
  { id: 'node-titan-counsel2', dealId: 'deal-titan', type: 'counsel', label: 'Wilson Sonsini', status: 'active', data: { role: 'Seller Counsel' } },
  { id: 'node-titan-escrow', dealId: 'deal-titan', type: 'escrow_agent', label: 'JPMorgan Escrow', status: 'pending', data: { holdback: 12500000 } },
  { id: 'node-titan-doc1', dealId: 'deal-titan', type: 'document', label: 'Stock Purchase Agreement', status: 'complete', data: { pages: 127 } },
  { id: 'node-titan-doc2', dealId: 'deal-titan', type: 'document', label: 'Side Letter - Acme', status: 'active', data: { pages: 4 } },
  { id: 'node-titan-bank1', dealId: 'deal-titan', type: 'bank_account', label: 'Apex Funding Account', status: 'active', data: { bank: 'JPMorgan', last4: '4521' } },
];

// Sample Graph Edges
export const mockGraphEdges: MockGraphEdge[] = [
  // Project Titan - Money flow
  { id: 'edge-1', dealId: 'deal-titan', source: 'node-titan-buyer', target: 'node-titan-escrow', type: 'payment_pending', label: 'Escrow Deposit', amount: 12500000 },
  { id: 'edge-2', dealId: 'deal-titan', source: 'node-titan-buyer', target: 'node-titan-inv1', type: 'payment_blocked', label: 'Series A Payout', amount: 2400000 },
  { id: 'edge-3', dealId: 'deal-titan', source: 'node-titan-buyer', target: 'node-titan-inv2', type: 'payment_pending', label: 'Founder Payout', amount: 15750000 },
  { id: 'edge-4', dealId: 'deal-titan', source: 'node-titan-buyer', target: 'node-titan-inv3', type: 'payment_complete', label: 'Common Payout', amount: 8925000 },
  
  // Document dependencies
  { id: 'edge-5', dealId: 'deal-titan', source: 'node-titan-doc2', target: 'node-titan-inv1', type: 'document_dependency', label: 'Governs' },
  { id: 'edge-6', dealId: 'deal-titan', source: 'node-titan-escrow', target: 'node-titan-doc1', type: 'approval_required', label: 'Requires Signature' },
  
  // Ownership
  { id: 'edge-7', dealId: 'deal-titan', source: 'node-titan-inv1', target: 'node-titan-seller', type: 'ownership', label: '10%' },
  { id: 'edge-8', dealId: 'deal-titan', source: 'node-titan-inv2', target: 'node-titan-seller', type: 'ownership', label: '50%' },
  { id: 'edge-9', dealId: 'deal-titan', source: 'node-titan-inv3', target: 'node-titan-seller', type: 'ownership', label: '30%' },
  
  // Counsel relationships
  { id: 'edge-10', dealId: 'deal-titan', source: 'node-titan-counsel1', target: 'node-titan-buyer', type: 'ownership', label: 'Represents' },
  { id: 'edge-11', dealId: 'deal-titan', source: 'node-titan-counsel2', target: 'node-titan-seller', type: 'ownership', label: 'Represents' },
];

// Helper functions
export const getDealById = (id: string) => mockDeals.find(d => d.id === id);
export const getPartiesForDeal = (dealId: string) => mockParties.filter(p => p.dealId === dealId);
export const getInsightsForDeal = (dealId: string) => mockInsights.filter(i => i.dealId === dealId);
export const getPaymentsForDeal = (dealId: string) => mockPayments.filter(p => p.dealId === dealId);
export const getMilestonesForDeal = (dealId: string) => mockMilestones.filter(m => m.dealId === dealId);
export const getGraphNodesForDeal = (dealId: string) => mockGraphNodes.filter(n => n.dealId === dealId);
export const getGraphEdgesForDeal = (dealId: string) => mockGraphEdges.filter(e => e.dealId === dealId);
