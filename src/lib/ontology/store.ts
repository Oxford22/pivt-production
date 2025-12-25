import { create } from 'zustand';
import type {
  OntologyState,
  OntologyObjects,
  OntologyRelationship,
  OntologyIndexes,
  OntologyObject,
  ObjectType,
  RelationshipType,
} from './types';

const createEmptyObjects = (): OntologyObjects => ({
  deals: {},
  parties: {},
  recipients: {},
  bank_accounts: {},
  documents: {},
  data_points: {},
  waterfalls: {},
  waterfall_tiers: {},
  escrows: {},
  discrepancies: {},
  calculations: {},
});

const createEmptyIndexes = (): OntologyIndexes => ({
  byType: {
    deal: [],
    party: [],
    recipient: [],
    bank_account: [],
    document: [],
    data_point: [],
    waterfall: [],
    waterfall_tier: [],
    escrow: [],
    discrepancy: [],
    calculation: [],
  },
  byRelationship: {},
});

interface OntologyStore extends OntologyState {
  // Setters
  setDealId: (dealId: string | null) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  setLoadingProgress: (progress: number) => void;
  loadingProgress: number;
  
  // Object management
  setObjects: (objects: OntologyObjects) => void;
  addObject: (type: ObjectType, object: OntologyObject) => void;
  updateObject: (type: ObjectType, id: string, updates: Partial<OntologyObject>) => void;
  removeObject: (type: ObjectType, id: string) => void;
  
  // Relationship management
  setRelationships: (relationships: OntologyRelationship[]) => void;
  addRelationship: (relationship: OntologyRelationship) => void;
  removeRelationship: (id: string) => void;
  
  // Index management
  rebuildIndexes: () => void;
  
  // Reset
  reset: () => void;
}

const getObjectsKey = (type: ObjectType): keyof OntologyObjects => {
  const mapping: Record<ObjectType, keyof OntologyObjects> = {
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
  return mapping[type];
};

export const useOntologyStore = create<OntologyStore>((set, get) => ({
  objects: createEmptyObjects(),
  relationships: [],
  indexes: createEmptyIndexes(),
  isLoading: false,
  loadingProgress: 0,
  error: null,
  dealId: null,

  setDealId: (dealId) => set({ dealId }),
  setLoading: (isLoading) => set({ isLoading, loadingProgress: isLoading ? 0 : 100 }),
  setError: (error) => set({ error }),
  setLoadingProgress: (progress) => set({ loadingProgress: progress }),

  setObjects: (objects) => {
    set({ objects });
    get().rebuildIndexes();
  },

  addObject: (type, object) => {
    const key = getObjectsKey(type);
    set((state) => ({
      objects: {
        ...state.objects,
        [key]: {
          ...state.objects[key],
          [object.id]: object,
        },
      },
    }));
    get().rebuildIndexes();
  },

  updateObject: (type, id, updates) => {
    const key = getObjectsKey(type);
    set((state) => {
      const existing = state.objects[key][id];
      if (!existing) return state;
      return {
        objects: {
          ...state.objects,
          [key]: {
            ...state.objects[key],
            [id]: { ...existing, ...updates, updatedAt: new Date() },
          },
        },
      };
    });
  },

  removeObject: (type, id) => {
    const key = getObjectsKey(type);
    set((state) => {
      const { [id]: removed, ...rest } = state.objects[key];
      return {
        objects: {
          ...state.objects,
          [key]: rest,
        },
        // Also remove related relationships
        relationships: state.relationships.filter(
          (r) => r.fromId !== id && r.toId !== id
        ),
      };
    });
    get().rebuildIndexes();
  },

  setRelationships: (relationships) => {
    set({ relationships });
    get().rebuildIndexes();
  },

  addRelationship: (relationship) => {
    set((state) => ({
      relationships: [...state.relationships, relationship],
    }));
    get().rebuildIndexes();
  },

  removeRelationship: (id) => {
    set((state) => ({
      relationships: state.relationships.filter((r) => r.id !== id),
    }));
    get().rebuildIndexes();
  },

  rebuildIndexes: () => {
    const { objects, relationships } = get();
    
    // Build byType index
    const byType: Record<ObjectType, string[]> = {
      deal: Object.keys(objects.deals),
      party: Object.keys(objects.parties),
      recipient: Object.keys(objects.recipients),
      bank_account: Object.keys(objects.bank_accounts),
      document: Object.keys(objects.documents),
      data_point: Object.keys(objects.data_points),
      waterfall: Object.keys(objects.waterfalls),
      waterfall_tier: Object.keys(objects.waterfall_tiers),
      escrow: Object.keys(objects.escrows),
      discrepancy: Object.keys(objects.discrepancies),
      calculation: Object.keys(objects.calculations),
    };

    // Build byRelationship index
    const byRelationship: Record<string, { outgoing: OntologyRelationship[]; incoming: OntologyRelationship[] }> = {};
    
    // Initialize for all objects
    Object.values(objects).forEach((typeObjects) => {
      Object.keys(typeObjects).forEach((id) => {
        byRelationship[id] = { outgoing: [], incoming: [] };
      });
    });

    // Populate relationships
    relationships.forEach((rel) => {
      if (byRelationship[rel.fromId]) {
        byRelationship[rel.fromId].outgoing.push(rel);
      }
      if (byRelationship[rel.toId]) {
        byRelationship[rel.toId].incoming.push(rel);
      }
    });

    set({ indexes: { byType, byRelationship } });
  },

  reset: () => {
    set({
      objects: createEmptyObjects(),
      relationships: [],
      indexes: createEmptyIndexes(),
      isLoading: false,
      loadingProgress: 0,
      error: null,
      dealId: null,
    });
  },
}));
