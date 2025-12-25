// Ontology Engine - Core exports
export * from './types';
export { useOntologyStore } from './store';
export {
  getObjectsByType,
  getObject,
  findObjectById,
  getRelated,
  getRelationships,
  findPath,
  getObjectGraph,
  getImpactRadius,
  getDealGraph,
  getRelatedByType,
  getLineage,
  getDependents,
  searchObjects,
} from './traversal';
