import { supabase } from "@/integrations/supabase/client";

export interface IroncladCondition {
  id: string;
  fieldId: string;
  name: string;
  value: boolean | string | number | null;
  category: string;
  priority: number;
  source: 'metadata' | 'signer' | 'workflow';
}

export interface IroncladSigner {
  name: string;
  role: string;
  signed: boolean;
  signedAt: string | null;
}

export interface IroncladContract {
  id: string;
  name: string;
  status: string;
  conditions: IroncladCondition[];
  signers: IroncladSigner[];
}

export interface IroncladSyncResult {
  success: boolean;
  created: number;
  updated: number;
  errors: string[];
  contract?: IroncladContract;
}

export interface SignatureStatus {
  signers: IroncladSigner[];
  totalSigners: number;
  signedCount: number;
  allSigned: boolean;
  progress: number;
}

/**
 * Check if Ironclad integration is configured
 */
export async function isIroncladConfigured(): Promise<boolean> {
  try {
    const { data, error } = await supabase.functions.invoke('ironclad-sync', {
      body: { action: 'check_config' }
    });
    return data?.configured ?? false;
  } catch {
    return false;
  }
}

/**
 * Get contract metadata from Ironclad
 */
export async function getContractMetadata(contractId: string): Promise<IroncladContract | null> {
  try {
    const { data, error } = await supabase.functions.invoke('ironclad-sync', {
      body: { action: 'get_contract_metadata', contractId }
    });

    if (error) throw error;
    return data as IroncladContract;
  } catch (e) {
    console.error('Failed to fetch Ironclad contract:', e);
    return null;
  }
}

/**
 * Sync closing conditions from Ironclad to database
 */
export async function syncClosingConditions(
  dealId: string, 
  contractId?: string
): Promise<IroncladSyncResult> {
  try {
    const { data, error } = await supabase.functions.invoke('ironclad-sync', {
      body: { action: 'sync_closing_conditions', dealId, contractId }
    });

    if (error) throw error;
    return data as IroncladSyncResult;
  } catch (e: any) {
    console.error('Failed to sync Ironclad conditions:', e);
    return {
      success: false,
      created: 0,
      updated: 0,
      errors: [e.message || 'Unknown error']
    };
  }
}

/**
 * Get signature status for a contract
 */
export async function getSignatureStatus(
  contractId?: string,
  dealId?: string
): Promise<SignatureStatus | null> {
  try {
    const { data, error } = await supabase.functions.invoke('ironclad-sync', {
      body: { action: 'get_signature_status', contractId, dealId }
    });

    if (error) throw error;
    return data as SignatureStatus;
  } catch (e) {
    console.error('Failed to get signature status:', e);
    return null;
  }
}

/**
 * Map Ironclad field names to human-readable names
 */
export const IRONCLAD_FIELD_LABELS: Record<string, string> = {
  "HSR_Approval_Received": "HSR Approval",
  "Stockholder_Consent_Signed": "Stockholder Consent",
  "Escrow_Agreement_Executed": "Escrow Agreement",
  "Third_Party_Consents_Obtained": "Third Party Consents",
  "FIRPTA_Certificate_Received": "FIRPTA Certificate",
  "Officer_Certificate_Signed": "Officer Certificate",
  "Good_Standing_Certificate_Received": "Good Standing Certificate",
  "Legal_Opinion_Delivered": "Legal Opinion",
  "Working_Capital_Agreed": "Working Capital Agreement",
  "MAC_Clause_No_Breach": "No MAC Breach",
};

/**
 * Get category color for condition display
 */
export function getConditionCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    regulatory: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    legal: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    financial: 'bg-green-500/20 text-green-400 border-green-500/30',
    tax: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  };
  return colors[category] || 'bg-muted text-muted-foreground border-border';
}
