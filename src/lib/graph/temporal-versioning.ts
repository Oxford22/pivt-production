/**
 * Temporal Versioning System for PIVT Knowledge Graph
 * Tracks point-in-time historical relationships and changes
 * Inspired by Bloomberg's knowledge graph temporal tracking
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { OntologyNode } from '@/lib/pivt-ontology/deal-ontology-store';

// ============================================================================
// TYPES
// ============================================================================

export type ChangeType = 
  | 'create'
  | 'update'
  | 'delete'
  | 'merge'
  | 'split'
  | 'link'
  | 'unlink'
  | 'resolve'
  | 'override';

export type ChangeSource = 
  | 'extraction'
  | 'user_edit'
  | 'ai_suggestion'
  | 'bulk_import'
  | 'api'
  | 'system'
  | 'merge_resolution';

export interface ChangeRecord {
  id: string;
  timestamp: string;
  changeType: ChangeType;
  source: ChangeSource;
  
  // What changed
  entityId: string;
  entityType: string;
  fieldPath?: string;
  
  // Values
  previousValue?: any;
  newValue?: any;
  
  // Context
  userId?: string;
  userName?: string;
  documentId?: string;
  documentName?: string;
  reason?: string;
  confidence?: number;
  
  // Relationships
  relatedEntityIds?: string[];
  parentChangeId?: string;
  
  // Metadata
  isReverted?: boolean;
  revertedAt?: string;
  revertedBy?: string;
}

export interface EntityVersion {
  id: string;
  entityId: string;
  version: number;
  timestamp: string;
  snapshot: OntologyNode;
  changeId: string;
  isLatest: boolean;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  type: 'change' | 'milestone' | 'extraction' | 'resolution';
  title: string;
  description?: string;
  entityIds: string[];
  changeIds?: string[];
  importance: 'high' | 'medium' | 'low';
}

export interface TemporalQuery {
  asOf?: string; // Point in time
  from?: string; // Range start
  to?: string; // Range end
  entityIds?: string[];
  entityTypes?: string[];
  changeTypes?: ChangeType[];
  sources?: ChangeSource[];
  userId?: string;
}

// ============================================================================
// TEMPORAL STORE
// ============================================================================

interface TemporalState {
  // Change history
  changes: ChangeRecord[];
  versions: EntityVersion[];
  timeline: TimelineEvent[];
  
  // Current view
  viewingAsOf: string | null; // null = current
  
  // Actions - Recording
  recordChange: (change: Omit<ChangeRecord, 'id' | 'timestamp'>) => ChangeRecord;
  recordBulkChanges: (changes: Omit<ChangeRecord, 'id' | 'timestamp'>[]) => ChangeRecord[];
  saveVersion: (entityId: string, snapshot: OntologyNode, changeId: string) => EntityVersion;
  addTimelineEvent: (event: Omit<TimelineEvent, 'id'>) => TimelineEvent;
  
  // Actions - Querying
  getChangesForEntity: (entityId: string) => ChangeRecord[];
  getChangesBetween: (from: string, to: string) => ChangeRecord[];
  getVersionsForEntity: (entityId: string) => EntityVersion[];
  getEntityAtTime: (entityId: string, timestamp: string) => EntityVersion | null;
  queryChanges: (query: TemporalQuery) => ChangeRecord[];
  
  // Actions - Time Travel
  setViewingAsOf: (timestamp: string | null) => void;
  getStateAsOf: (timestamp: string) => Map<string, OntologyNode>;
  
  // Actions - Revert
  revertChange: (changeId: string, userId?: string) => boolean;
  revertToVersion: (entityId: string, version: number, userId?: string) => boolean;
  
  // Actions - Utility
  getTimeline: (entityIds?: string[]) => TimelineEvent[];
  getRecentChanges: (limit?: number) => ChangeRecord[];
  clearHistory: (beforeTimestamp?: string) => void;
}

/**
 * Generate unique ID
 */
function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Temporal Versioning Store with localStorage persistence
 */
export const useTemporalStore = create<TemporalState>()(
  persist(
    (set, get) => ({
      // Initial state
      changes: [],
      versions: [],
      timeline: [],
      viewingAsOf: null,
      
      // Record a single change
      recordChange: (change) => {
        const record: ChangeRecord = {
          ...change,
          id: `change_${generateId()}`,
          timestamp: new Date().toISOString(),
        };
        
        set(state => ({
          changes: [...state.changes, record],
        }));
        
        return record;
      },
      
      // Record multiple changes at once
      recordBulkChanges: (changes) => {
        const timestamp = new Date().toISOString();
        const records: ChangeRecord[] = changes.map((change, index) => ({
          ...change,
          id: `change_${generateId()}_${index}`,
          timestamp,
        }));
        
        set(state => ({
          changes: [...state.changes, ...records],
        }));
        
        return records;
      },
      
      // Save a version snapshot
      saveVersion: (entityId, snapshot, changeId) => {
        const state = get();
        const existingVersions = state.versions.filter(v => v.entityId === entityId);
        const nextVersion = existingVersions.length + 1;
        
        // Mark previous versions as not latest
        const updatedVersions = state.versions.map(v => 
          v.entityId === entityId ? { ...v, isLatest: false } : v
        );
        
        const newVersion: EntityVersion = {
          id: `version_${generateId()}`,
          entityId,
          version: nextVersion,
          timestamp: new Date().toISOString(),
          snapshot: { ...snapshot },
          changeId,
          isLatest: true,
        };
        
        set({
          versions: [...updatedVersions, newVersion],
        });
        
        return newVersion;
      },
      
      // Add a timeline event
      addTimelineEvent: (event) => {
        const newEvent: TimelineEvent = {
          ...event,
          id: `event_${generateId()}`,
        };
        
        set(state => ({
          timeline: [...state.timeline, newEvent].sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          ),
        }));
        
        return newEvent;
      },
      
      // Get all changes for an entity
      getChangesForEntity: (entityId) => {
        return get().changes
          .filter(c => c.entityId === entityId || c.relatedEntityIds?.includes(entityId))
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      },
      
      // Get changes between two timestamps
      getChangesBetween: (from, to) => {
        const fromTime = new Date(from).getTime();
        const toTime = new Date(to).getTime();
        
        return get().changes.filter(c => {
          const changeTime = new Date(c.timestamp).getTime();
          return changeTime >= fromTime && changeTime <= toTime;
        }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      },
      
      // Get all versions for an entity
      getVersionsForEntity: (entityId) => {
        return get().versions
          .filter(v => v.entityId === entityId)
          .sort((a, b) => b.version - a.version);
      },
      
      // Get entity state at a specific time
      getEntityAtTime: (entityId, timestamp) => {
        const targetTime = new Date(timestamp).getTime();
        
        const versions = get().versions
          .filter(v => v.entityId === entityId)
          .filter(v => new Date(v.timestamp).getTime() <= targetTime)
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        
        return versions[0] || null;
      },
      
      // Query changes with filters
      queryChanges: (query) => {
        let results = get().changes;
        
        // Filter by time
        if (query.asOf) {
          const asOfTime = new Date(query.asOf).getTime();
          results = results.filter(c => new Date(c.timestamp).getTime() <= asOfTime);
        }
        if (query.from) {
          const fromTime = new Date(query.from).getTime();
          results = results.filter(c => new Date(c.timestamp).getTime() >= fromTime);
        }
        if (query.to) {
          const toTime = new Date(query.to).getTime();
          results = results.filter(c => new Date(c.timestamp).getTime() <= toTime);
        }
        
        // Filter by entity
        if (query.entityIds && query.entityIds.length > 0) {
          const entitySet = new Set(query.entityIds);
          results = results.filter(c => 
            entitySet.has(c.entityId) || 
            c.relatedEntityIds?.some(id => entitySet.has(id))
          );
        }
        
        // Filter by entity type
        if (query.entityTypes && query.entityTypes.length > 0) {
          const typeSet = new Set(query.entityTypes);
          results = results.filter(c => typeSet.has(c.entityType));
        }
        
        // Filter by change type
        if (query.changeTypes && query.changeTypes.length > 0) {
          const changeTypeSet = new Set(query.changeTypes);
          results = results.filter(c => changeTypeSet.has(c.changeType));
        }
        
        // Filter by source
        if (query.sources && query.sources.length > 0) {
          const sourceSet = new Set(query.sources);
          results = results.filter(c => sourceSet.has(c.source));
        }
        
        // Filter by user
        if (query.userId) {
          results = results.filter(c => c.userId === query.userId);
        }
        
        return results.sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
      },
      
      // Set the "as of" viewing time
      setViewingAsOf: (timestamp) => {
        set({ viewingAsOf: timestamp });
      },
      
      // Get full state as of a specific time
      getStateAsOf: (timestamp) => {
        const state = get();
        const targetTime = new Date(timestamp).getTime();
        const entityMap = new Map<string, OntologyNode>();
        
        // Get unique entity IDs
        const entityIds = new Set(state.versions.map(v => v.entityId));
        
        // For each entity, find the version at the target time
        entityIds.forEach(entityId => {
          const version = state.versions
            .filter(v => v.entityId === entityId)
            .filter(v => new Date(v.timestamp).getTime() <= targetTime)
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
          
          if (version) {
            entityMap.set(entityId, version.snapshot);
          }
        });
        
        return entityMap;
      },
      
      // Revert a specific change
      revertChange: (changeId, userId) => {
        const state = get();
        const change = state.changes.find(c => c.id === changeId);
        
        if (!change || change.isReverted) return false;
        
        // Mark as reverted
        set(state => ({
          changes: state.changes.map(c => 
            c.id === changeId 
              ? { 
                  ...c, 
                  isReverted: true, 
                  revertedAt: new Date().toISOString(),
                  revertedBy: userId,
                }
              : c
          ),
        }));
        
        // Record the revert as a new change
        get().recordChange({
          changeType: 'update',
          source: 'user_edit',
          entityId: change.entityId,
          entityType: change.entityType,
          fieldPath: change.fieldPath,
          previousValue: change.newValue,
          newValue: change.previousValue,
          userId,
          reason: `Reverted change ${changeId}`,
          parentChangeId: changeId,
        });
        
        return true;
      },
      
      // Revert entity to a specific version
      revertToVersion: (entityId, version, userId) => {
        const state = get();
        const targetVersion = state.versions.find(
          v => v.entityId === entityId && v.version === version
        );
        
        if (!targetVersion) return false;
        
        // Record the revert
        get().recordChange({
          changeType: 'update',
          source: 'user_edit',
          entityId,
          entityType: targetVersion.snapshot.type,
          previousValue: 'current',
          newValue: `version ${version}`,
          userId,
          reason: `Reverted to version ${version}`,
        });
        
        // Save new version with the old snapshot
        get().saveVersion(entityId, targetVersion.snapshot, `revert_to_v${version}`);
        
        return true;
      },
      
      // Get timeline events
      getTimeline: (entityIds) => {
        const state = get();
        
        if (!entityIds || entityIds.length === 0) {
          return state.timeline;
        }
        
        const entitySet = new Set(entityIds);
        return state.timeline.filter(e => 
          e.entityIds.some(id => entitySet.has(id))
        );
      },
      
      // Get recent changes
      getRecentChanges: (limit = 50) => {
        return get().changes
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
          .slice(0, limit);
      },
      
      // Clear old history
      clearHistory: (beforeTimestamp) => {
        if (!beforeTimestamp) {
          set({ changes: [], versions: [], timeline: [] });
          return;
        }
        
        const cutoffTime = new Date(beforeTimestamp).getTime();
        
        set(state => ({
          changes: state.changes.filter(c => 
            new Date(c.timestamp).getTime() >= cutoffTime
          ),
          versions: state.versions.filter(v => 
            new Date(v.timestamp).getTime() >= cutoffTime || v.isLatest
          ),
          timeline: state.timeline.filter(e => 
            new Date(e.timestamp).getTime() >= cutoffTime
          ),
        }));
      },
    }),
    {
      name: 'pivt-temporal-history',
      partialize: (state) => ({
        changes: state.changes.slice(-1000), // Keep last 1000 changes
        versions: state.versions.filter(v => v.isLatest), // Keep only latest versions
        timeline: state.timeline.slice(-100), // Keep last 100 events
      }),
    }
  )
);

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Create a change record for entity creation
 */
export function createEntityChange(
  entity: OntologyNode,
  source: ChangeSource,
  documentId?: string,
  documentName?: string,
  userId?: string
): Omit<ChangeRecord, 'id' | 'timestamp'> {
  return {
    changeType: 'create',
    source,
    entityId: entity.id,
    entityType: entity.type,
    newValue: entity,
    documentId,
    documentName,
    userId,
    confidence: entity.confidence,
  };
}

/**
 * Create a change record for entity update
 */
export function createUpdateChange(
  entityId: string,
  entityType: string,
  fieldPath: string,
  previousValue: any,
  newValue: any,
  source: ChangeSource,
  userId?: string,
  reason?: string
): Omit<ChangeRecord, 'id' | 'timestamp'> {
  return {
    changeType: 'update',
    source,
    entityId,
    entityType,
    fieldPath,
    previousValue,
    newValue,
    userId,
    reason,
  };
}

/**
 * Create a change record for discrepancy resolution
 */
export function createResolutionChange(
  discrepancyId: string,
  resolvedValue: any,
  source: ChangeSource,
  userId?: string,
  reason?: string
): Omit<ChangeRecord, 'id' | 'timestamp'> {
  return {
    changeType: 'resolve',
    source,
    entityId: discrepancyId,
    entityType: 'discrepancy',
    newValue: resolvedValue,
    userId,
    reason,
  };
}

/**
 * Format timestamp for display
 */
export function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  // Less than 1 minute
  if (diff < 60000) {
    return 'Just now';
  }
  
  // Less than 1 hour
  if (diff < 3600000) {
    const minutes = Math.floor(diff / 60000);
    return `${minutes}m ago`;
  }
  
  // Less than 24 hours
  if (diff < 86400000) {
    const hours = Math.floor(diff / 3600000);
    return `${hours}h ago`;
  }
  
  // Less than 7 days
  if (diff < 604800000) {
    const days = Math.floor(diff / 86400000);
    return `${days}d ago`;
  }
  
  // Format as date
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Get change type display info
 */
export function getChangeTypeInfo(changeType: ChangeType): { label: string; icon: string; color: string } {
  const info: Record<ChangeType, { label: string; icon: string; color: string }> = {
    create: { label: 'Created', icon: '➕', color: 'green' },
    update: { label: 'Updated', icon: '✏️', color: 'blue' },
    delete: { label: 'Deleted', icon: '🗑️', color: 'red' },
    merge: { label: 'Merged', icon: '🔀', color: 'purple' },
    split: { label: 'Split', icon: '✂️', color: 'orange' },
    link: { label: 'Linked', icon: '🔗', color: 'cyan' },
    unlink: { label: 'Unlinked', icon: '⛓️‍💥', color: 'gray' },
    resolve: { label: 'Resolved', icon: '✅', color: 'green' },
    override: { label: 'Override', icon: '⚡', color: 'yellow' },
  };
  
  return info[changeType] || { label: changeType, icon: '•', color: 'gray' };
}

/**
 * Get source display info
 */
export function getSourceInfo(source: ChangeSource): { label: string; icon: string } {
  const info: Record<ChangeSource, { label: string; icon: string }> = {
    extraction: { label: 'Document Extraction', icon: '📄' },
    user_edit: { label: 'User Edit', icon: '👤' },
    ai_suggestion: { label: 'AI Suggestion', icon: '🤖' },
    bulk_import: { label: 'Bulk Import', icon: '📥' },
    api: { label: 'API', icon: '🔌' },
    system: { label: 'System', icon: '⚙️' },
    merge_resolution: { label: 'Merge Resolution', icon: '🔀' },
  };
  
  return info[source] || { label: source, icon: '•' };
}

/**
 * Group changes by date
 */
export function groupChangesByDate(changes: ChangeRecord[]): Map<string, ChangeRecord[]> {
  const groups = new Map<string, ChangeRecord[]>();
  
  changes.forEach(change => {
    const date = new Date(change.timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    
    if (!groups.has(date)) {
      groups.set(date, []);
    }
    groups.get(date)!.push(change);
  });
  
  return groups;
}

/**
 * Generate diff between two entity versions
 */
export function generateDiff(
  oldVersion: OntologyNode,
  newVersion: OntologyNode
): { field: string; oldValue: any; newValue: any }[] {
  const diffs: { field: string; oldValue: any; newValue: any }[] = [];
  
  const allKeys = new Set([
    ...Object.keys(oldVersion),
    ...Object.keys(newVersion),
  ]);
  
  allKeys.forEach(key => {
    const oldVal = (oldVersion as any)[key];
    const newVal = (newVersion as any)[key];
    
    if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
      diffs.push({
        field: key,
        oldValue: oldVal,
        newValue: newVal,
      });
    }
  });
  
  return diffs;
}

export default {
  useTemporalStore,
  createEntityChange,
  createUpdateChange,
  createResolutionChange,
  formatTimestamp,
  getChangeTypeInfo,
  getSourceInfo,
  groupChangesByDate,
  generateDiff,
};
