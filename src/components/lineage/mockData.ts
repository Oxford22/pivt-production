import { LineageNode, LineageEdge, DealLineageData, VerificationStatus } from './types';

// Generate mock data for demonstration
export const generateMockDealLineage = (dealName: string = 'TechFlow Acquisition'): DealLineageData => {
  const purchasePrice = 24500000;
  const escrowPercentage = 10;
  const escrowAmount = purchasePrice * (escrowPercentage / 100);

  const nodes: LineageNode[] = [
    // Source nodes
    {
      id: 'source-spa',
      type: 'source',
      position: { x: 0, y: 0 },
      data: {
        label: 'Stock Purchase Agreement',
        type: 'source',
        status: 'verified',
        sourceType: 'document',
        description: 'TechFlow_SPA_Final.pdf',
        confidence: 98
      }
    },
    {
      id: 'source-cap',
      type: 'source',
      position: { x: 0, y: 0 },
      data: {
        label: 'Cap Table',
        type: 'source',
        status: 'verified',
        sourceType: 'cap_table',
        description: 'Q4 2024 Capitalization',
        confidence: 100
      }
    },
    {
      id: 'source-debt',
      type: 'source',
      position: { x: 0, y: 0 },
      data: {
        label: 'Debt Schedule',
        type: 'source',
        status: 'verified',
        sourceType: 'debt_schedule',
        description: 'Outstanding obligations',
        confidence: 95
      }
    },
    {
      id: 'source-wire',
      type: 'source',
      position: { x: 0, y: 0 },
      data: {
        label: 'Wire Instructions',
        type: 'source',
        status: 'pending',
        sourceType: 'document',
        description: '47 recipient bank details',
        confidence: 92
      }
    },

    // Purchase Price node
    {
      id: 'purchase-price',
      type: 'calculation',
      position: { x: 0, y: 0 },
      data: {
        label: 'Total Purchase Price',
        type: 'calculation',
        status: 'verified',
        amount: purchasePrice,
        formula: 'SPA Article 2.1 - Total Consideration',
        inputs: ['Stock Purchase Agreement']
      }
    },

    // Waterfall Tiers
    {
      id: 'tier-1',
      type: 'tier',
      position: { x: 0, y: 0 },
      data: {
        label: 'Transaction Expenses',
        type: 'tier',
        status: 'verified',
        amount: 850000,
        tierNumber: 1,
        tierCategory: 'Closing costs & fees'
      }
    },
    {
      id: 'tier-2',
      type: 'tier',
      position: { x: 0, y: 0 },
      data: {
        label: 'Debt Payoff',
        type: 'tier',
        status: 'verified',
        amount: 3200000,
        tierNumber: 2,
        tierCategory: 'Outstanding debt obligations'
      }
    },
    {
      id: 'tier-3',
      type: 'tier',
      position: { x: 0, y: 0 },
      data: {
        label: 'Escrow Holdback',
        type: 'tier',
        status: 'verified',
        amount: escrowAmount,
        tierNumber: 3,
        tierCategory: `${escrowPercentage}% indemnification holdback`
      }
    },
    {
      id: 'tier-4',
      type: 'tier',
      position: { x: 0, y: 0 },
      data: {
        label: 'Equity Distribution',
        type: 'tier',
        status: 'verified',
        amount: purchasePrice - 850000 - 3200000 - escrowAmount,
        tierNumber: 4,
        tierCategory: 'Shareholder proceeds'
      }
    },

    // Payment calculations
    {
      id: 'calc-escrow',
      type: 'calculation',
      position: { x: 0, y: 0 },
      data: {
        label: 'Escrow Calculation',
        type: 'calculation',
        status: 'verified',
        amount: escrowAmount,
        formula: `Purchase Price × ${escrowPercentage}%`,
        inputs: ['Purchase Price', 'Escrow Percentage']
      }
    },
    {
      id: 'calc-net',
      type: 'calculation',
      position: { x: 0, y: 0 },
      data: {
        label: 'Net Distributable',
        type: 'calculation',
        status: 'verified',
        amount: purchasePrice - 850000 - 3200000 - escrowAmount,
        formula: 'Purchase - Expenses - Debt - Escrow',
        inputs: ['Purchase Price', 'Tier 1', 'Tier 2', 'Tier 3']
      }
    },

    // Recipient nodes (sample)
    {
      id: 'recipient-1',
      type: 'recipient',
      position: { x: 0, y: 0 },
      data: {
        label: 'Rachel Martinez',
        type: 'recipient',
        status: 'verified',
        amount: 2450000,
        recipientName: 'Rachel Martinez',
        bankInfo: 'Chase ****4521',
        shares: 45000,
        ownershipPercentage: 0.042
      }
    },
    {
      id: 'recipient-2',
      type: 'recipient',
      position: { x: 0, y: 0 },
      data: {
        label: 'David Kim',
        type: 'recipient',
        status: 'verified',
        amount: 1890000,
        recipientName: 'David Kim',
        bankInfo: 'BofA ****8832',
        shares: 38000,
        ownershipPercentage: 0.035
      }
    },
    {
      id: 'recipient-3',
      type: 'recipient',
      position: { x: 0, y: 0 },
      data: {
        label: 'Jennifer Wong',
        type: 'recipient',
        status: 'discrepancy',
        amount: 1650000,
        recipientName: 'Jennifer Wong',
        bankInfo: 'Wells Fargo ****2190',
        shares: 32000,
        ownershipPercentage: 0.030
      }
    },
    {
      id: 'recipient-4',
      type: 'recipient',
      position: { x: 0, y: 0 },
      data: {
        label: 'Michael Chen',
        type: 'recipient',
        status: 'pending',
        amount: 1420000,
        recipientName: 'Michael Chen',
        bankInfo: 'Pending',
        shares: 28000,
        ownershipPercentage: 0.026
      }
    },
    {
      id: 'recipient-5',
      type: 'recipient',
      position: { x: 0, y: 0 },
      data: {
        label: 'Sarah Johnson',
        type: 'recipient',
        status: 'verified',
        amount: 1180000,
        recipientName: 'Sarah Johnson',
        bankInfo: 'Citi ****7744',
        shares: 24000,
        ownershipPercentage: 0.022
      }
    },
    {
      id: 'recipient-other',
      type: 'payment',
      position: { x: 0, y: 0 },
      data: {
        label: '42 Other Recipients',
        type: 'payment',
        status: 'pending',
        amount: 11860000,
        description: 'Click to expand all recipients'
      }
    }
  ];

  const edges: LineageEdge[] = [
    // Sources to purchase price
    { id: 'e-spa-pp', source: 'source-spa', target: 'purchase-price', animated: false },
    
    // Sources to tiers
    { id: 'e-cap-t4', source: 'source-cap', target: 'tier-4', animated: false },
    { id: 'e-debt-t2', source: 'source-debt', target: 'tier-2', animated: false },
    
    // Purchase price to tiers
    { id: 'e-pp-t1', source: 'purchase-price', target: 'tier-1', animated: false },
    { id: 'e-pp-t2', source: 'purchase-price', target: 'tier-2', animated: false },
    { id: 'e-pp-t3', source: 'purchase-price', target: 'tier-3', animated: false },
    { id: 'e-pp-t4', source: 'purchase-price', target: 'tier-4', animated: false },

    // Calculations
    { id: 'e-t3-calc', source: 'tier-3', target: 'calc-escrow', animated: false },
    { id: 'e-t4-calc', source: 'tier-4', target: 'calc-net', animated: false },

    // Wire instructions to recipients
    { id: 'e-wire-r1', source: 'source-wire', target: 'recipient-1', animated: false },
    { id: 'e-wire-r2', source: 'source-wire', target: 'recipient-2', animated: false },
    { id: 'e-wire-r3', source: 'source-wire', target: 'recipient-3', animated: false },
    { id: 'e-wire-r4', source: 'source-wire', target: 'recipient-4', animated: false },
    { id: 'e-wire-r5', source: 'source-wire', target: 'recipient-5', animated: false },
    
    // Tier 4 to recipients
    { id: 'e-t4-r1', source: 'calc-net', target: 'recipient-1', animated: false },
    { id: 'e-t4-r2', source: 'calc-net', target: 'recipient-2', animated: false },
    { id: 'e-t4-r3', source: 'calc-net', target: 'recipient-3', animated: false },
    { id: 'e-t4-r4', source: 'calc-net', target: 'recipient-4', animated: false },
    { id: 'e-t4-r5', source: 'calc-net', target: 'recipient-5', animated: false },
    { id: 'e-t4-rother', source: 'calc-net', target: 'recipient-other', animated: false }
  ];

  return {
    dealName,
    purchasePrice,
    escrowPercentage,
    escrowAmount,
    totalRecipients: 47,
    nodes,
    edges
  };
};
