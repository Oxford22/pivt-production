export type NodeType = 'source' | 'calculation' | 'tier' | 'payment' | 'recipient' | 'deal' | 'party' | 'document' | 'bank' | 'discrepancy';
export type VerificationStatus = 'verified' | 'pending' | 'discrepancy' | 'draft';
export type SourceType = 'cap_table' | 'debt_schedule' | 'preference' | 'manual' | 'document' | 'calculation';

export interface LineageNodeData {
  label: string;
  type: NodeType;
  status: VerificationStatus;
  amount?: number;
  sourceType?: SourceType;
  description?: string;
  confidence?: number;
  lastUpdated?: Date;
  metadata?: Record<string, unknown>;
  objectType?: string;
  // For recipients
  recipientName?: string;
  bankInfo?: string;
  shares?: number;
  ownershipPercentage?: number;
  kycStatus?: string;
  email?: string;
  // For tiers
  tierNumber?: number;
  tierCategory?: string;
  // For calculations
  formula?: string;
  inputs?: string[] | any;
  // For parties
  role?: string;
  // For documents
  category?: string;
  // For bank accounts
  accountNumber?: string;
  routingNumber?: string | null;
  // For discrepancies
  severity?: string;
  discrepancyType?: string;
  field?: string;
  sourceAValue?: string;
  sourceBValue?: string;
  discrepancyStatus?: string;
  // For deals
  closingDate?: string;
  buyerName?: string | null;
  // Index signature for React Flow compatibility
  [key: string]: unknown;
}

export interface LineageNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: LineageNodeData;
  style?: React.CSSProperties;
  hidden?: boolean;
}

export interface LineageEdge {
  id: string;
  source: string;
  target: string;
  animated?: boolean;
  style?: React.CSSProperties;
  label?: string;
  data?: {
    transformationType?: string;
    amount?: number;
  };
}

export interface DealLineageData {
  dealName: string;
  purchasePrice: number;
  escrowPercentage: number;
  escrowAmount: number;
  totalRecipients: number;
  nodes: LineageNode[];
  edges: LineageEdge[];
}

export interface ImpactAnalysisResult {
  affectedNodes: string[];
  deltaMap: Map<string, { before: number; after: number; delta: number }>;
}
