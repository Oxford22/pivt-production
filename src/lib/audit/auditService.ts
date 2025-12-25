/**
 * PIVT Cryptographic Audit Trail Service
 * Stubbed implementation - tables don't exist in current schema
 */

export type ActorType = 'user' | 'system' | 'api' | 'automation';
export type ActionCategory = 'authentication' | 'data_access' | 'modification' | 'approval' | 'disbursement' | 'verification' | 'compliance' | 'system';

export interface AuditEntry {
  id: string;
  sequenceNumber: number;
  createdAt: string;
  actorId: string | null;
  actorType: ActorType;
  actionType: string;
  actionCategory: ActionCategory;
  resourceType: string;
  resourceId: string;
  metadata: Record<string, any> | null;
  entryHash: string;
  previousHash: string;
  chainId: string;
}

export interface VerificationResult {
  valid: boolean;
  entriesVerified: number;
  merkleRootValid: boolean;
  verificationTimestamp: string;
}

export interface CreateAuditEntryParams {
  actorId?: string;
  actorType: ActorType;
  actionType: string;
  actionCategory: ActionCategory;
  resourceType: string;
  resourceId: string;
  metadata?: Record<string, any>;
  chainId: string;
}

// Stub function for logging audit events
export async function logAuditEvent(
  action: string,
  category: ActionCategory,
  resourceType: string,
  resourceId: string,
  metadata?: Record<string, any>
): Promise<void> {
  console.log('Audit event:', { action, category, resourceType, resourceId, metadata });
}

class AuditService {
  async createEntry(params: CreateAuditEntryParams): Promise<{ success: boolean; entryId?: string; error?: string }> {
    console.log('Audit entry:', params);
    return { success: true, entryId: `audit-${Date.now()}` };
  }

  async verifyChain(): Promise<VerificationResult> {
    return { valid: true, entriesVerified: 0, merkleRootValid: true, verificationTimestamp: new Date().toISOString() };
  }

  async queryEntries(): Promise<AuditEntry[]> {
    return [];
  }

  private mapEntryFromDb(row: any): AuditEntry {
    return {
      id: row.id,
      sequenceNumber: 0,
      createdAt: row.created_at,
      actorId: row.user_id,
      actorType: 'user',
      actionType: row.action_type,
      actionCategory: 'modification',
      resourceType: row.entity_type || '',
      resourceId: row.entity_id || '',
      metadata: row.metadata,
      entryHash: '',
      previousHash: '',
      chainId: '',
    };
  }
}

export const auditService = new AuditService();
export default auditService;
