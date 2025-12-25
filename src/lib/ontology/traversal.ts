import type {
  OntologyObject,
  OntologyRelationship,
  ObjectType,
  RelationshipType,
  ObjectGraph,
  ImpactResult,
  PathResult,
  OntologyObjects,
  OntologyIndexes,
  CalculationObject,
} from './types';

// Helper to get object from objects store
const getObjectFromStore = (
  objects: OntologyObjects,
  type: ObjectType,
  id: string
): OntologyObject | null => {
  const typeMap: Record<ObjectType, keyof OntologyObjects> = {
    deal: 'deals',
    party: 'parties',
    recipient: 'recipients',
    bank_account: 'bank_accounts',
    document: 'documents',
    data_point: 'data_points',
    waterfall: 'waterfalls',
    waterfall_tier: 'waterfall_tiers',
    escrow: 'escrows',
    discrepancy: 'discrepancies',
    calculation: 'calculations',
  };
  const key = typeMap[type];
  return (objects[key] as Record<string, OntologyObject>)[id] || null;
};

// Get all objects of a specific type
export function getObjectsByType(
  objects: OntologyObjects,
  indexes: OntologyIndexes,
  type: ObjectType
): OntologyObject[] {
  const ids = indexes.byType[type] || [];
  return ids
    .map((id) => getObjectFromStore(objects, type, id))
    .filter((obj): obj is OntologyObject => obj !== null);
}

// Get a single object by type and ID
export function getObject(
  objects: OntologyObjects,
  type: ObjectType,
  id: string
): OntologyObject | null {
  return getObjectFromStore(objects, type, id);
}

// Find object by ID (searches all types)
export function findObjectById(
  objects: OntologyObjects,
  id: string
): OntologyObject | null {
  const types: ObjectType[] = [
    'deal', 'party', 'recipient', 'bank_account', 'document',
    'data_point', 'waterfall', 'waterfall_tier', 'escrow',
    'discrepancy', 'calculation'
  ];
  
  for (const type of types) {
    const obj = getObjectFromStore(objects, type, id);
    if (obj) return obj;
  }
  return null;
}

// Traverse relationships from an object
export function getRelated(
  objects: OntologyObjects,
  indexes: OntologyIndexes,
  objectId: string,
  relationshipType?: RelationshipType,
  direction: 'outgoing' | 'incoming' | 'both' = 'outgoing'
): OntologyObject[] {
  const index = indexes.byRelationship[objectId];
  if (!index) return [];

  const results: OntologyObject[] = [];
  const seen = new Set<string>();

  const processRelationships = (rels: OntologyRelationship[], targetKey: 'toId' | 'fromId', targetTypeKey: 'toType' | 'fromType') => {
    rels.forEach((rel) => {
      if (relationshipType && rel.relationshipType !== relationshipType) return;
      const targetId = rel[targetKey];
      const targetType = rel[targetTypeKey];
      if (seen.has(targetId)) return;
      seen.add(targetId);
      const obj = getObjectFromStore(objects, targetType, targetId);
      if (obj) results.push(obj);
    });
  };

  if (direction === 'outgoing' || direction === 'both') {
    processRelationships(index.outgoing, 'toId', 'toType');
  }
  if (direction === 'incoming' || direction === 'both') {
    processRelationships(index.incoming, 'fromId', 'fromType');
  }

  return results;
}

// Get relationships for an object
export function getRelationships(
  indexes: OntologyIndexes,
  objectId: string,
  direction: 'outgoing' | 'incoming' | 'both' = 'both'
): OntologyRelationship[] {
  const index = indexes.byRelationship[objectId];
  if (!index) return [];

  if (direction === 'both') {
    return [...index.outgoing, ...index.incoming];
  }
  return direction === 'outgoing' ? index.outgoing : index.incoming;
}

// Find path between two objects using BFS
export function findPath(
  objects: OntologyObjects,
  indexes: OntologyIndexes,
  fromId: string,
  toId: string
): PathResult | null {
  if (fromId === toId) {
    return { path: [fromId], relationships: [] };
  }

  const visited = new Set<string>();
  const queue: { id: string; path: string[]; rels: OntologyRelationship[] }[] = [
    { id: fromId, path: [fromId], rels: [] }
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    
    if (visited.has(current.id)) continue;
    visited.add(current.id);

    const index = indexes.byRelationship[current.id];
    if (!index) continue;

    // Check all connected nodes
    const allRels = [...index.outgoing, ...index.incoming];
    for (const rel of allRels) {
      const nextId = rel.fromId === current.id ? rel.toId : rel.fromId;
      
      if (nextId === toId) {
        return {
          path: [...current.path, nextId],
          relationships: [...current.rels, rel],
        };
      }

      if (!visited.has(nextId)) {
        queue.push({
          id: nextId,
          path: [...current.path, nextId],
          rels: [...current.rels, rel],
        });
      }
    }
  }

  return null;
}

// Get object graph (object + N levels of relationships)
export function getObjectGraph(
  objects: OntologyObjects,
  indexes: OntologyIndexes,
  objectId: string,
  depth: number = 2
): ObjectGraph {
  const nodes: OntologyObject[] = [];
  const edges: OntologyRelationship[] = [];
  const visitedNodes = new Set<string>();
  const visitedEdges = new Set<string>();

  const rootObj = findObjectById(objects, objectId);
  if (!rootObj) return { nodes: [], edges: [] };

  const explore = (id: string, currentDepth: number) => {
    if (currentDepth > depth || visitedNodes.has(id)) return;
    visitedNodes.add(id);

    const obj = findObjectById(objects, id);
    if (obj) nodes.push(obj);

    const index = indexes.byRelationship[id];
    if (!index) return;

    [...index.outgoing, ...index.incoming].forEach((rel) => {
      if (visitedEdges.has(rel.id)) return;
      visitedEdges.add(rel.id);
      edges.push(rel);

      const nextId = rel.fromId === id ? rel.toId : rel.fromId;
      explore(nextId, currentDepth + 1);
    });
  };

  explore(objectId, 0);

  return { nodes, edges };
}

// Impact analysis: what changes if this object changes?
export function getImpactRadius(
  objects: OntologyObjects,
  indexes: OntologyIndexes,
  objectId: string
): ImpactResult {
  const affected: OntologyObject[] = [];
  const calculations: CalculationObject[] = [];
  const visited = new Set<string>();
  let totalRiskAmount = 0;

  const explore = (id: string) => {
    if (visited.has(id)) return;
    visited.add(id);

    const obj = findObjectById(objects, id);
    if (!obj) return;

    if (id !== objectId) {
      affected.push(obj);
      
      // Track calculations
      if (obj.type === 'calculation') {
        calculations.push(obj as CalculationObject);
      }
      
      // Track risk amounts from discrepancies
      if (obj.type === 'discrepancy') {
        const disc = obj as any;
        if (disc.riskAmount) {
          totalRiskAmount += disc.riskAmount;
        }
      }
    }

    // Follow outgoing relationships (downstream impact)
    const index = indexes.byRelationship[id];
    if (!index) return;

    index.outgoing.forEach((rel) => {
      // Follow certain relationship types for impact analysis
      const impactRelTypes: RelationshipType[] = [
        'HAS_RECIPIENT', 'HAS_DISCREPANCY', 'DISTRIBUTES_TO', 
        'USED_IN', 'PRODUCES', 'AFFECTS', 'CALCULATED_FROM'
      ];
      if (impactRelTypes.includes(rel.relationshipType)) {
        explore(rel.toId);
      }
    });
  };

  explore(objectId);

  return { affected, calculations, totalRiskAmount };
}

// Get all objects connected to a deal
export function getDealGraph(
  objects: OntologyObjects,
  indexes: OntologyIndexes,
  dealId: string
): ObjectGraph {
  return getObjectGraph(objects, indexes, dealId, 10);
}

// Find all objects of a type related to another object
export function getRelatedByType(
  objects: OntologyObjects,
  indexes: OntologyIndexes,
  objectId: string,
  targetType: ObjectType
): OntologyObject[] {
  const graph = getObjectGraph(objects, indexes, objectId, 5);
  return graph.nodes.filter((node) => node.type === targetType);
}

// Get lineage (upstream sources) for an object
export function getLineage(
  objects: OntologyObjects,
  indexes: OntologyIndexes,
  objectId: string
): ObjectGraph {
  const nodes: OntologyObject[] = [];
  const edges: OntologyRelationship[] = [];
  const visited = new Set<string>();

  const explore = (id: string) => {
    if (visited.has(id)) return;
    visited.add(id);

    const obj = findObjectById(objects, id);
    if (obj) nodes.push(obj);

    const index = indexes.byRelationship[id];
    if (!index) return;

    // Follow incoming relationships (upstream lineage)
    index.incoming.forEach((rel) => {
      if (!edges.find((e) => e.id === rel.id)) {
        edges.push(rel);
      }
      explore(rel.fromId);
    });
  };

  explore(objectId);

  return { nodes, edges };
}

// Get dependents (downstream objects) for an object
export function getDependents(
  objects: OntologyObjects,
  indexes: OntologyIndexes,
  objectId: string
): ObjectGraph {
  const nodes: OntologyObject[] = [];
  const edges: OntologyRelationship[] = [];
  const visited = new Set<string>();

  const explore = (id: string) => {
    if (visited.has(id)) return;
    visited.add(id);

    const obj = findObjectById(objects, id);
    if (obj) nodes.push(obj);

    const index = indexes.byRelationship[id];
    if (!index) return;

    // Follow outgoing relationships (downstream dependents)
    index.outgoing.forEach((rel) => {
      if (!edges.find((e) => e.id === rel.id)) {
        edges.push(rel);
      }
      explore(rel.toId);
    });
  };

  explore(objectId);

  return { nodes, edges };
}

// Search objects by property value
export function searchObjects(
  objects: OntologyObjects,
  query: string,
  types?: ObjectType[]
): OntologyObject[] {
  const results: OntologyObject[] = [];
  const lowerQuery = query.toLowerCase();

  const searchInType = (typeObjects: Record<string, OntologyObject>) => {
    Object.values(typeObjects).forEach((obj) => {
      const searchableFields = JSON.stringify(obj).toLowerCase();
      if (searchableFields.includes(lowerQuery)) {
        results.push(obj);
      }
    });
  };

  const typesToSearch = types || [
    'deal', 'party', 'recipient', 'bank_account', 'document',
    'data_point', 'waterfall', 'waterfall_tier', 'escrow',
    'discrepancy', 'calculation'
  ];

  typesToSearch.forEach((type) => {
    const key = {
      deal: 'deals',
      party: 'parties',
      recipient: 'recipients',
      bank_account: 'bank_accounts',
      document: 'documents',
      data_point: 'data_points',
      waterfall: 'waterfalls',
      waterfall_tier: 'waterfall_tiers',
      escrow: 'escrows',
      discrepancy: 'discrepancies',
      calculation: 'calculations',
    }[type] as keyof OntologyObjects;
    
    searchInType(objects[key] as Record<string, OntologyObject>);
  });

  return results;
}
