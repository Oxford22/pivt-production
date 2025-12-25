// Policy Diff Engine
// Compare two policy versions and generate structured diff

import type {
  PolicyDefinition,
  PolicyDiff,
  PolicyChange,
  ChangeImpact,
  DiffSummary,
  CovenantPolicy,
  BorrowingBasePolicy,
} from './types';

export interface DiffOptions {
  ignoreMetadata?: boolean;
  deepCompare?: boolean;
  calculateImpact?: boolean;
}

export class PolicyDiffEngine {
  /**
   * Generate a diff between two policy versions
   */
  diff(
    policyA: PolicyDefinition,
    policyB: PolicyDefinition,
    options: DiffOptions = {}
  ): PolicyDiff {
    const changes: PolicyChange[] = [];

    // Compare top-level fields
    this.compareObjects(policyA, policyB, '', changes, options);

    // Generate summary
    const summary = this.generateSummary(changes);

    return {
      commitA: policyA.id,
      commitB: policyB.id,
      changes,
      summary,
    };
  }

  /**
   * Generate a human-readable diff report
   */
  generateReport(diff: PolicyDiff): string {
    const lines: string[] = [];

    lines.push('# Policy Diff Report');
    lines.push('');
    lines.push(`Comparing: ${diff.commitA} → ${diff.commitB}`);
    lines.push('');
    lines.push(`## Summary`);
    lines.push(`- Total changes: ${diff.summary.totalChanges}`);
    lines.push(`- Added: ${diff.summary.added}`);
    lines.push(`- Removed: ${diff.summary.removed}`);
    lines.push(`- Modified: ${diff.summary.modified}`);
    lines.push(`- Impact Level: ${diff.summary.impactLevel.toUpperCase()}`);
    lines.push('');

    if (diff.changes.length > 0) {
      lines.push('## Changes');
      lines.push('');

      for (const change of diff.changes) {
        const icon = change.type === 'added' ? '+' : change.type === 'removed' ? '-' : '~';
        lines.push(`### ${icon} ${change.path}`);
        
        if (change.type === 'modified') {
          lines.push(`- Old: \`${JSON.stringify(change.oldValue)}\``);
          lines.push(`- New: \`${JSON.stringify(change.newValue)}\``);
        } else if (change.type === 'added') {
          lines.push(`- Value: \`${JSON.stringify(change.newValue)}\``);
        } else {
          lines.push(`- Value: \`${JSON.stringify(change.oldValue)}\``);
        }

        if (change.impactAnalysis) {
          lines.push(`- Impact: ${change.impactAnalysis.severity}`);
          lines.push(`- ${change.impactAnalysis.description}`);
        }

        lines.push('');
      }
    }

    return lines.join('\n');
  }

  /**
   * Calculate the impact of changes on entities
   */
  calculateImpact(
    changes: PolicyChange[],
    affectedEntities: string[]
  ): ChangeImpact[] {
    return changes.map(change => ({
      severity: this.determineSeverity(change),
      affectedEntities,
      description: this.describeImpact(change),
    }));
  }

  // ============ Private Methods ============

  private compareObjects(
    objA: unknown,
    objB: unknown,
    path: string,
    changes: PolicyChange[],
    options: DiffOptions
  ): void {
    // Handle null/undefined
    if (objA === null || objA === undefined) {
      if (objB !== null && objB !== undefined) {
        changes.push({
          path: path || 'root',
          type: 'added',
          newValue: objB,
          impactAnalysis: options.calculateImpact 
            ? this.analyzeChange(path, undefined, objB)
            : undefined,
        });
      }
      return;
    }

    if (objB === null || objB === undefined) {
      changes.push({
        path: path || 'root',
        type: 'removed',
        oldValue: objA,
        impactAnalysis: options.calculateImpact 
          ? this.analyzeChange(path, objA, undefined)
          : undefined,
      });
      return;
    }

    // Skip metadata if option set
    if (options.ignoreMetadata && path === 'metadata') {
      return;
    }

    // Compare primitives
    if (typeof objA !== 'object' || typeof objB !== 'object') {
      if (objA !== objB) {
        changes.push({
          path,
          type: 'modified',
          oldValue: objA,
          newValue: objB,
          impactAnalysis: options.calculateImpact 
            ? this.analyzeChange(path, objA, objB)
            : undefined,
        });
      }
      return;
    }

    // Compare arrays
    if (Array.isArray(objA) && Array.isArray(objB)) {
      this.compareArrays(objA, objB, path, changes, options);
      return;
    }

    // Compare objects
    const allKeys = new Set([
      ...Object.keys(objA as object),
      ...Object.keys(objB as object),
    ]);

    for (const key of allKeys) {
      const newPath = path ? `${path}.${key}` : key;
      const valueA = (objA as Record<string, unknown>)[key];
      const valueB = (objB as Record<string, unknown>)[key];

      if (options.deepCompare) {
        this.compareObjects(valueA, valueB, newPath, changes, options);
      } else {
        // Shallow comparison
        if (JSON.stringify(valueA) !== JSON.stringify(valueB)) {
          if (valueA === undefined) {
            changes.push({ path: newPath, type: 'added', newValue: valueB });
          } else if (valueB === undefined) {
            changes.push({ path: newPath, type: 'removed', oldValue: valueA });
          } else {
            changes.push({
              path: newPath,
              type: 'modified',
              oldValue: valueA,
              newValue: valueB,
            });
          }
        }
      }
    }
  }

  private compareArrays(
    arrA: unknown[],
    arrB: unknown[],
    path: string,
    changes: PolicyChange[],
    options: DiffOptions
  ): void {
    const maxLen = Math.max(arrA.length, arrB.length);

    for (let i = 0; i < maxLen; i++) {
      const itemPath = `${path}[${i}]`;

      if (i >= arrA.length) {
        changes.push({
          path: itemPath,
          type: 'added',
          newValue: arrB[i],
        });
      } else if (i >= arrB.length) {
        changes.push({
          path: itemPath,
          type: 'removed',
          oldValue: arrA[i],
        });
      } else if (options.deepCompare) {
        this.compareObjects(arrA[i], arrB[i], itemPath, changes, options);
      } else if (JSON.stringify(arrA[i]) !== JSON.stringify(arrB[i])) {
        changes.push({
          path: itemPath,
          type: 'modified',
          oldValue: arrA[i],
          newValue: arrB[i],
        });
      }
    }
  }

  private generateSummary(changes: PolicyChange[]): DiffSummary {
    const added = changes.filter(c => c.type === 'added').length;
    const removed = changes.filter(c => c.type === 'removed').length;
    const modified = changes.filter(c => c.type === 'modified').length;

    // Determine overall impact level
    let impactLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';

    for (const change of changes) {
      if (change.impactAnalysis) {
        const severity: ChangeImpact['severity'] = change.impactAnalysis.severity;
        if (severity === 'critical') {
          impactLevel = 'critical';
          break;
        } else if (severity === 'high') {
          impactLevel = 'high';
        } else if (severity === 'medium' && impactLevel === 'low') {
          impactLevel = 'medium';
        }
      }
    }

    // Also check for critical path changes
    const criticalPaths = ['threshold', 'advanceRate', 'limit', 'formula'];
    for (const change of changes) {
      for (const critical of criticalPaths) {
        if (change.path.toLowerCase().includes(critical)) {
          if (impactLevel === 'low') impactLevel = 'medium';
          if (impactLevel === 'medium' && change.type === 'modified') impactLevel = 'high';
        }
      }
    }

    return {
      totalChanges: changes.length,
      added,
      removed,
      modified,
      impactLevel,
    };
  }

  private analyzeChange(
    path: string,
    oldValue: unknown,
    newValue: unknown
  ): ChangeImpact {
    const severity = this.determineSeverity({ path, type: 'modified', oldValue, newValue });
    
    return {
      severity,
      affectedEntities: [],
      description: this.describeImpact({ path, type: 'modified', oldValue, newValue }),
    };
  }

  private determineSeverity(change: PolicyChange): 'low' | 'medium' | 'high' | 'critical' {
    const path = change.path.toLowerCase();

    // High impact changes
    if (path.includes('threshold') || path.includes('limit')) {
      return 'high';
    }

    // High impact changes
    if (
      path.includes('advancerate') ||
      path.includes('formula') ||
      path.includes('ineligib')
    ) {
      return 'high';
    }

    // Medium impact
    if (
      path.includes('rule') ||
      path.includes('condition') ||
      path.includes('reserve')
    ) {
      return 'medium';
    }

    // Low impact
    return 'low';
  }

  private describeImpact(change: PolicyChange): string {
    const path = change.path.toLowerCase();

    if (path.includes('threshold')) {
      if (change.type === 'modified') {
        const oldNum = Number(change.oldValue);
        const newNum = Number(change.newValue);
        const direction = newNum > oldNum ? 'increased' : 'decreased';
        const pct = Math.abs(((newNum - oldNum) / oldNum) * 100).toFixed(1);
        return `Threshold ${direction} by ${pct}% (${change.oldValue} → ${change.newValue})`;
      }
    }

    if (path.includes('advancerate')) {
      return `Advance rate changed, affecting borrowing capacity`;
    }

    if (path.includes('rule') && change.type === 'added') {
      return `New rule added - may affect eligibility calculations`;
    }

    if (path.includes('rule') && change.type === 'removed') {
      return `Rule removed - may increase eligible amounts`;
    }

    if (change.type === 'modified') {
      return `Value changed from ${JSON.stringify(change.oldValue)} to ${JSON.stringify(change.newValue)}`;
    }

    if (change.type === 'added') {
      return `New value added: ${JSON.stringify(change.newValue)}`;
    }

    return `Value removed: ${JSON.stringify(change.oldValue)}`;
  }
}

// Export singleton
export const policyDiffEngine = new PolicyDiffEngine();

/**
 * Convenience function to generate a quick hash for a policy
 */
export function hashPolicy(policy: PolicyDefinition): string {
  const content = JSON.stringify(policy);
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}
