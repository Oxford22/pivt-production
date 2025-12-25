/**
 * PIVT 2.0 Ontology UI
 * Export all components and utilities
 */

// Main canvas
export { OntologyCanvas, default as OntologyCanvasDefault } from './OntologyCanvas';

// Components
export { Header } from './components/Header';
export { Sidebar } from './components/Sidebar';
export { DetailPanel } from './components/DetailPanel';
export { CommandPalette } from './components/CommandPalette';

// Node types
export { nodeTypes, FundNode, DealNode, PartyNode, DocumentNode, MoneyNode, DiscrepancyNode } from './nodes';

// Store
export {
  useOntologyGraphStore,
  generateSampleOntologyData,
  type EntityType,
  type EntityStatus,
  type DealStage,
  type PartyRole,
  type BaseEntity,
  type FundEntity,
  type DealEntity,
  type PartyEntity,
  type DocumentEntity,
  type MoneyFlowEntity,
  type DiscrepancyEntity,
  type AnyEntity,
  type OntologyNodeData,
  type OntologyNode,
  type OntologyEdge,
} from './ontology-graph-store';

// Design tokens
export {
  colors,
  typography,
  shadows,
  glass,
  animations,
  layout,
  zoomLevels,
  getStatusColor,
  getEntityColor,
  getZoomLevel,
  formatCurrency,
} from './design-tokens';
