/**
 * PIVT Ontology Components
 * 
 * High-contrast, black/white visualization components for the PIVT ontology system.
 * Includes network graph, object cards, and Newton AI assistant.
 */

// Existing components
export { ObjectCard } from './ObjectCard';
export { ObjectInspector } from './ObjectInspector';
export { RelationshipList } from './RelationshipList';
export { GraphExplorer } from './GraphExplorer';
export { NewtonOntologyChat } from './NewtonOntologyChat';
export { ImpactAnalysisPanel } from './ImpactAnalysisPanel';
export { EntityResolutionDialog } from './EntityResolutionDialog';
export { OntologyFilterPanel, getDefaultFilters } from './OntologyFilterPanel';
export { SavedViewsPanel } from './SavedViewsPanel';
export type { OntologyFilters } from './OntologyFilterPanel';

// New visualization components (Jobs redesign)
export { default as OntologyNetworkGraph } from './OntologyNetworkGraph';
export {
  defaultPIVTNodes,
  defaultPIVTConnections,
  defaultPIVTObjectCards,
  type NetworkNode,
  type NetworkConnection,
  type NodeType,
} from './OntologyNetworkGraph';

// New object card components
export { default as OntologyObjectCard } from './OntologyObjectCard';
export {
  OntologyObjectCardCompact,
  type OntologyObject,
  type ObjectType,
  type ObjectProperty,
  type ObjectFunction,
  type ObjectAction,
  type ObjectAutomation,
} from './OntologyObjectCard';

// New Newton AI assistant
export { default as NewtonAssistant } from './NewtonAssistant';
export { NewtonFAB, type ChatMessage } from './NewtonAssistant';
