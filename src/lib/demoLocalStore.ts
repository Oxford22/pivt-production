// Demo local storage for storing deals and documents without authentication
// This allows the demo flow to work end-to-end without requiring a database

export interface DemoDocument {
  id: string;
  dealId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  documentType: string;
  extractedData: any;
  confidence: number;
  status: 'queued' | 'processing' | 'completed' | 'error';
  createdAt: string;
}

export interface DemoDiscrepancy {
  id: string;
  dealId: string;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  field: string;
  description: string;
  source1: { document: string; value: string };
  source2: { document: string; value: string };
  recommendation: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface DemoDeal {
  id: string;
  name: string;
  type: 'ma_buyside' | 'ma_sellside' | 'credit' | 'lbo';
  status: 'setup' | 'active' | 'closed';
  documents: DemoDocument[];
  discrepancies: DemoDiscrepancy[];
  extractedData: {
    dealName?: string;
    projectName?: string;
    targetName?: string;
    buyerName?: string;
    sponsorName?: string;
    purchasePrice?: number;
    enterpriseValue?: number;
    revenue?: number;
    ebitda?: number;
    closingDate?: string;
    [key: string]: any;
  };
  createdAt: string;
  updatedAt: string;
}

const DEMO_DEALS_KEY = 'pivt_demo_deals';
const DEMO_CURRENT_DEAL_KEY = 'pivt_demo_current_deal';

// Get all demo deals from localStorage
export function getDemoDeals(): DemoDeal[] {
  try {
    const data = localStorage.getItem(DEMO_DEALS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

// Get a specific demo deal by ID
export function getDemoDeal(dealId: string): DemoDeal | null {
  const deals = getDemoDeals();
  return deals.find(d => d.id === dealId) || null;
}

// Save a demo deal
export function saveDemoDeal(deal: DemoDeal): void {
  const deals = getDemoDeals();
  const existingIndex = deals.findIndex(d => d.id === deal.id);
  
  if (existingIndex >= 0) {
    deals[existingIndex] = { ...deal, updatedAt: new Date().toISOString() };
  } else {
    deals.push(deal);
  }
  
  localStorage.setItem(DEMO_DEALS_KEY, JSON.stringify(deals));
}

// Create a new demo deal
export function createDemoDeal(name: string, type: DemoDeal['type'] = 'ma_buyside'): DemoDeal {
  const deal: DemoDeal = {
    id: crypto.randomUUID(),
    name,
    type,
    status: 'setup',
    documents: [],
    discrepancies: [],
    extractedData: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  saveDemoDeal(deal);
  setCurrentDemoDeal(deal.id);
  
  return deal;
}

// Add a document to a demo deal
export function addDemoDocument(dealId: string, doc: Omit<DemoDocument, 'dealId' | 'createdAt'>): DemoDocument {
  const deal = getDemoDeal(dealId);
  if (!deal) throw new Error('Deal not found');
  
  const document: DemoDocument = {
    ...doc,
    dealId,
    createdAt: new Date().toISOString()
  };
  
  deal.documents.push(document);
  
  // Merge extracted data into deal
  if (doc.extractedData) {
    deal.extractedData = { ...deal.extractedData, ...doc.extractedData };
  }
  
  saveDemoDeal(deal);
  return document;
}

// Update a document in a demo deal
export function updateDemoDocument(dealId: string, docId: string, updates: Partial<DemoDocument>): void {
  const deal = getDemoDeal(dealId);
  if (!deal) return;
  
  const docIndex = deal.documents.findIndex(d => d.id === docId);
  if (docIndex >= 0) {
    deal.documents[docIndex] = { ...deal.documents[docIndex], ...updates };
    
    // Merge extracted data into deal
    if (updates.extractedData) {
      deal.extractedData = { ...deal.extractedData, ...updates.extractedData };
    }
    
    saveDemoDeal(deal);
  }
}

// Add discrepancies to a demo deal
export function addDemoDiscrepancies(dealId: string, discrepancies: Omit<DemoDiscrepancy, 'dealId' | 'createdAt' | 'status'>[]): void {
  const deal = getDemoDeal(dealId);
  if (!deal) return;
  
  const newDiscrepancies: DemoDiscrepancy[] = discrepancies.map(d => ({
    ...d,
    dealId,
    status: 'open',
    createdAt: new Date().toISOString()
  }));
  
  deal.discrepancies = [...deal.discrepancies, ...newDiscrepancies];
  saveDemoDeal(deal);
}

// Update deal status
export function updateDemoDealStatus(dealId: string, status: DemoDeal['status']): void {
  const deal = getDemoDeal(dealId);
  if (!deal) return;
  
  deal.status = status;
  saveDemoDeal(deal);
}

// Get/set current demo deal
export function getCurrentDemoDealId(): string | null {
  return localStorage.getItem(DEMO_CURRENT_DEAL_KEY);
}

export function setCurrentDemoDeal(dealId: string): void {
  localStorage.setItem(DEMO_CURRENT_DEAL_KEY, dealId);
}

export function getCurrentDemoDeal(): DemoDeal | null {
  const dealId = getCurrentDemoDealId();
  return dealId ? getDemoDeal(dealId) : null;
}

// Delete a demo deal
export function deleteDemoDeal(dealId: string): void {
  const deals = getDemoDeals().filter(d => d.id !== dealId);
  localStorage.setItem(DEMO_DEALS_KEY, JSON.stringify(deals));
  
  if (getCurrentDemoDealId() === dealId) {
    localStorage.removeItem(DEMO_CURRENT_DEAL_KEY);
  }
}

// Clear all demo data
export function clearDemoData(): void {
  localStorage.removeItem(DEMO_DEALS_KEY);
  localStorage.removeItem(DEMO_CURRENT_DEAL_KEY);
}

// Detect discrepancies between documents
export function detectDemoDiscrepancies(deal: DemoDeal): DemoDiscrepancy[] {
  const detected: DemoDiscrepancy[] = [];
  const docs = deal.documents.filter(d => d.status === 'completed' && d.extractedData);
  
  if (docs.length < 2) return detected;
  
  // Compare extracted data across documents
  for (let i = 0; i < docs.length; i++) {
    for (let j = i + 1; j < docs.length; j++) {
      const doc1 = docs[i];
      const doc2 = docs[j];
      const data1 = doc1.extractedData;
      const data2 = doc2.extractedData;
      
      // Compare EBITDA
      if (data1?.ebitda && data2?.ebitda) {
        const ebitda1 = parseFloat(String(data1.ebitda).replace(/[^0-9.-]/g, ''));
        const ebitda2 = parseFloat(String(data2.ebitda).replace(/[^0-9.-]/g, ''));
        if (!isNaN(ebitda1) && !isNaN(ebitda2) && Math.abs(ebitda1 - ebitda2) > 0.01) {
          const variance = Math.abs((ebitda1 - ebitda2) / Math.max(ebitda1, ebitda2) * 100);
          if (variance > 5) {
            detected.push({
              id: crypto.randomUUID(),
              dealId: deal.id,
              type: 'ebitda_mismatch',
              severity: variance > 20 ? 'critical' : variance > 10 ? 'high' : 'medium',
              field: 'EBITDA',
              description: `EBITDA values differ by ${variance.toFixed(1)}% between documents`,
              source1: { document: doc1.fileName, value: `$${ebitda1.toFixed(1)}M` },
              source2: { document: doc2.fileName, value: `$${ebitda2.toFixed(1)}M` },
              recommendation: 'Reconcile EBITDA definition. Check for adjustments, one-time items, or different time periods.',
              status: 'open',
              createdAt: new Date().toISOString()
            });
          }
        }
      }
      
      // Compare Revenue
      if (data1?.revenue && data2?.revenue) {
        const rev1 = parseFloat(String(data1.revenue).replace(/[^0-9.-]/g, ''));
        const rev2 = parseFloat(String(data2.revenue).replace(/[^0-9.-]/g, ''));
        if (!isNaN(rev1) && !isNaN(rev2) && Math.abs(rev1 - rev2) > 0.01) {
          const variance = Math.abs((rev1 - rev2) / Math.max(rev1, rev2) * 100);
          if (variance > 5) {
            detected.push({
              id: crypto.randomUUID(),
              dealId: deal.id,
              type: 'revenue_mismatch',
              severity: variance > 15 ? 'high' : 'medium',
              field: 'Revenue',
              description: `Revenue values differ by ${variance.toFixed(1)}% between documents`,
              source1: { document: doc1.fileName, value: `$${rev1.toFixed(1)}M` },
              source2: { document: doc2.fileName, value: `$${rev2.toFixed(1)}M` },
              recommendation: 'Verify revenue recognition period and methodology.',
              status: 'open',
              createdAt: new Date().toISOString()
            });
          }
        }
      }
      
      // Compare Enterprise Value / Purchase Price
      const price1 = data1?.purchasePrice || data1?.enterpriseValue || data1?.totalConsideration;
      const price2 = data2?.purchasePrice || data2?.enterpriseValue || data2?.totalConsideration;
      if (price1 && price2) {
        const p1 = parseFloat(String(price1).replace(/[^0-9.-]/g, ''));
        const p2 = parseFloat(String(price2).replace(/[^0-9.-]/g, ''));
        if (!isNaN(p1) && !isNaN(p2) && Math.abs(p1 - p2) > 0.01) {
          const variance = Math.abs((p1 - p2) / Math.max(p1, p2) * 100);
          if (variance > 2) {
            detected.push({
              id: crypto.randomUUID(),
              dealId: deal.id,
              type: 'valuation_mismatch',
              severity: variance > 10 ? 'critical' : 'high',
              field: 'Enterprise Value / Purchase Price',
              description: `Valuation differs by ${variance.toFixed(1)}% between documents`,
              source1: { document: doc1.fileName, value: `$${p1.toFixed(0)}M` },
              source2: { document: doc2.fileName, value: `$${p2.toFixed(0)}M` },
              recommendation: 'Confirm which valuation is authoritative and reconcile differences.',
              status: 'open',
              createdAt: new Date().toISOString()
            });
          }
        }
      }
      
      // Compare Closing Date
      if (data1?.closingDate && data2?.closingDate && data1.closingDate !== data2.closingDate) {
        detected.push({
          id: crypto.randomUUID(),
          dealId: deal.id,
          type: 'date_mismatch',
          severity: 'high',
          field: 'Closing Date',
          description: 'Target closing dates differ between documents',
          source1: { document: doc1.fileName, value: data1.closingDate },
          source2: { document: doc2.fileName, value: data2.closingDate },
          recommendation: 'Verify the authoritative closing date and update all documents.',
          status: 'open',
          createdAt: new Date().toISOString()
        });
      }
    }
  }
  
  return detected;
}
