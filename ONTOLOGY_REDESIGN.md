# PIVT Ontology System Redesign

## Current Problems

1. **No Data Flow**: Extraction results from NewDeal don't populate the ontology
2. **Empty State**: DealIntelligence page shows "No Ontology Data Yet" even after successful extractions
3. **No Visualization**: No visual graph of deal relationships
4. **No PE Analysis**: Financial metrics aren't analyzed against PE thresholds
5. **No Cross-Document Linking**: Documents aren't connected to show relationships

## Redesigned Ontology Architecture

### 1. Core Entity Types (Nodes)

```typescript
// Deal Node - Central entity
interface DealNode {
  id: string;
  type: 'deal';
  name: string;
  dealType: 'ma' | 'lbo' | 'private_credit' | 'growth_equity';
  status: 'active' | 'closed' | 'terminated';
  purchasePrice?: number;
  closingDate?: string;
  peScore?: number; // 0-100 PE attractiveness score
}

// Party Node - Buyers, Sellers, Advisors
interface PartyNode {
  id: string;
  type: 'party';
  name: string;
  role: 'buyer' | 'seller' | 'target' | 'advisor' | 'counsel' | 'lender' | 'escrow_agent';
  entityType: 'individual' | 'corporation' | 'fund' | 'bank';
}

// Document Node - Uploaded documents
interface DocumentNode {
  id: string;
  type: 'document';
  name: string;
  documentType: 'cim' | 'loi' | 'closing_statement' | 'kyc_aml' | 'financial_model';
  confidence: number;
  fieldsExtracted: number;
  uploadedAt: string;
}

// Metric Node - Financial metrics
interface MetricNode {
  id: string;
  type: 'metric';
  metricType: MetricType;
  value: number;
  period?: string;
  confidence: number;
  peRating: 'elite' | 'strong' | 'acceptable' | 'weak' | 'danger';
  source: string; // Document ID
}

// Recipient Node - Waterfall recipients
interface RecipientNode {
  id: string;
  type: 'recipient';
  name: string;
  amount: number;
  percentage: number;
  tier: number;
  paymentStatus: 'pending' | 'approved' | 'paid' | 'failed';
}

// Discrepancy Node - Data conflicts
interface DiscrepancyNode {
  id: string;
  type: 'discrepancy';
  field: string;
  values: { source: string; value: any }[];
  severity: 'high' | 'medium' | 'low';
  resolved: boolean;
}
```

### 2. Relationship Types (Edges)

```typescript
type OntologyEdge = 
  | { type: 'has_party'; from: DealNode; to: PartyNode }
  | { type: 'has_document'; from: DealNode; to: DocumentNode }
  | { type: 'has_metric'; from: DealNode; to: MetricNode }
  | { type: 'has_recipient'; from: DealNode; to: RecipientNode }
  | { type: 'extracted_from'; from: MetricNode; to: DocumentNode }
  | { type: 'pays_to'; from: DealNode; to: RecipientNode }
  | { type: 'advised_by'; from: PartyNode; to: PartyNode }
  | { type: 'conflicts_with'; from: MetricNode; to: DiscrepancyNode }
  | { type: 'references'; from: DocumentNode; to: PartyNode }
```

### 3. Visual Graph Layout

```
                    ┌─────────────────┐
                    │     DEAL        │
                    │ Project Atlas   │
                    │ PE Score: 78    │
                    └────────┬────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
        ▼                    ▼                    ▼
┌───────────────┐   ┌───────────────┐   ┌───────────────┐
│   PARTIES     │   │   DOCUMENTS   │   │   METRICS     │
├───────────────┤   ├───────────────┤   ├───────────────┤
│ Buyer: KKR    │   │ CIM (90%)     │   │ Revenue: $120M│
│ Seller: ABC   │   │ Waterfall(100)│   │ EBITDA: $9.6M │
│ Counsel: S&C  │   │ LOI (90%)     │   │ Margin: 8%    │
└───────────────┘   └───────────────┘   └───────────────┘
                             │
                             ▼
                    ┌───────────────┐
                    │  RECIPIENTS   │
                    ├───────────────┤
                    │ Escrow: $1.4B │
                    │ Equity: $120M │
                    │ Pref: $13.6M  │
                    └───────────────┘
```

### 4. PE Investment Analysis Dashboard

Display extracted metrics with PE threshold analysis:

| Metric | Value | PE Rating | Threshold |
|--------|-------|-----------|-----------|
| Revenue Growth | 15% | ✅ Strong | 10-20% |
| EBITDA Margin | 8% | ⚠️ Weak | <10% turnaround |
| Debt/EBITDA | 3.5x | ✅ Strong | 3.0-4.5x standard |
| Interest Coverage | 4.2x | ✅ Strong | >4x comfortable |
| FCF Conversion | 72% | ✅ Strong | 60-80% |
| Customer Concentration | 18% | ⚠️ Acceptable | 10-20% |

**Overall PE Score: 72/100** - Strong investment candidate

### 5. Data Flow Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  NewDeal    │────▶│ Ontology    │────▶│ Deal        │
│  Page       │     │ Store       │     │ Intelligence│
│             │     │ (Zustand)   │     │ Page        │
└─────────────┘     └─────────────┘     └─────────────┘
      │                   │                   │
      │                   │                   │
      ▼                   ▼                   ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ Extract     │     │ Build       │     │ Visualize   │
│ Documents   │     │ Ontology    │     │ Graph       │
│ via AI      │     │ Graph       │     │ + PE Score  │
└─────────────┘     └─────────────┘     └─────────────┘
```

### 6. Implementation Plan

#### Phase 1: Fix Data Flow (Critical)
1. Update NewDeal to call `buildOntology()` after extraction
2. Update DealIntelligence to read from ontology store
3. Add localStorage fallback for extraction history

#### Phase 2: Enhance Visualization
1. Add React Flow graph visualization
2. Color-code nodes by type
3. Show confidence scores on document nodes
4. Highlight discrepancies

#### Phase 3: PE Analysis Integration
1. Calculate PE scores from extracted metrics
2. Display threshold analysis table
3. Show "Ideal Profile" checklist
4. Add investment recommendation

#### Phase 4: Cross-Document Intelligence
1. Detect discrepancies between documents
2. Link metrics to source documents
3. Show data lineage
4. Enable drill-down into sources

## Files to Update

1. `src/pages/NewDeal.tsx` - Add ontology building after extraction
2. `src/pages/DealIntelligence.tsx` - Read from ontology store, add visualization
3. `src/lib/pivt-ontology/ontology-builder.ts` - Enhance graph building
4. `src/lib/pivt-ontology/ontology-store.ts` - Add persistence
5. `src/components/pivt/PIVTDocumentSync.tsx` - Add localStorage fallback
6. `src/components/deals/PEMetricsAnalysis.tsx` - PE threshold analysis
7. NEW: `src/components/pivt/OntologyGraph.tsx` - Visual graph component
8. NEW: `src/components/pivt/PEScoreCard.tsx` - PE score display

## Success Criteria

1. ✅ Extraction results automatically populate ontology
2. ✅ DealIntelligence shows visual graph of deal entities
3. ✅ PE metrics displayed with color-coded thresholds
4. ✅ Extraction history shows all processed documents
5. ✅ Cross-document discrepancies highlighted
6. ✅ Data persists across page refreshes
