import { useMemo } from 'react';
import { 
  ExtractionResult, 
  Recipient, 
  DealSetupData,
  Party,
  DealFinancials,
  DealTimeline,
  DealConditions
} from '@/components/deal-wizard/types';

export interface FieldScore {
  field: string;
  label: string;
  category: 'deal' | 'recipient' | 'financial' | 'party' | 'timeline' | 'conditions';
  importance: 'critical' | 'important' | 'optional';
  status: 'complete' | 'partial' | 'missing';
  value?: string | number;
  source?: string;
}

export interface CategoryScore {
  category: string;
  label: string;
  score: number;
  maxScore: number;
  percentage: number;
  fields: FieldScore[];
  criticalMissing: number;
  importantMissing: number;
}

export interface DataQualityResult {
  overallScore: number;
  overallPercentage: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  gradeColor: string;
  categories: CategoryScore[];
  criticalMissing: FieldScore[];
  importantMissing: FieldScore[];
  isApprovalReady: boolean;
  blockers: string[];
}

// Field definitions with importance levels
const DEAL_FIELDS = [
  { field: 'dealName', label: 'Deal Name', importance: 'critical' as const },
  { field: 'buyerName', label: 'Buyer Name', importance: 'critical' as const },
  { field: 'targetCompany', label: 'Target Company', importance: 'critical' as const },
  { field: 'purchasePrice', label: 'Purchase Price', importance: 'critical' as const },
  { field: 'closingDate', label: 'Closing Date', importance: 'critical' as const },
  { field: 'escrowPercentage', label: 'Escrow Percentage', importance: 'important' as const },
  { field: 'escrowPeriodMonths', label: 'Escrow Period', importance: 'important' as const },
  { field: 'perSharePrice', label: 'Per Share Price', importance: 'important' as const },
  { field: 'totalShares', label: 'Total Shares', importance: 'important' as const },
  { field: 'dealStructure', label: 'Deal Structure', importance: 'optional' as const },
  { field: 'signingDate', label: 'Signing Date', importance: 'optional' as const },
];

const RECIPIENT_FIELDS = [
  { field: 'name', label: 'Recipient Name', importance: 'critical' as const },
  { field: 'grossAmount', label: 'Gross Amount', importance: 'critical' as const },
  { field: 'netPayment', label: 'Net Payment', importance: 'critical' as const },
  { field: 'bankName', label: 'Bank Name', importance: 'critical' as const },
  { field: 'routingNumber', label: 'Routing Number', importance: 'critical' as const },
  { field: 'accountNumber', label: 'Account Number', importance: 'critical' as const },
  { field: 'email', label: 'Email Address', importance: 'important' as const },
  { field: 'shares', label: 'Share Count', importance: 'important' as const },
  { field: 'ownershipPercentage', label: 'Ownership %', importance: 'important' as const },
  { field: 'type', label: 'Recipient Type', importance: 'optional' as const },
];

const FINANCIAL_FIELDS = [
  { field: 'escrowAmount', label: 'Escrow Amount', importance: 'important' as const },
  { field: 'legalFees', label: 'Legal Fees', importance: 'optional' as const },
  { field: 'advisoryFees', label: 'Advisory Fees', importance: 'optional' as const },
  { field: 'transactionExpenses', label: 'Transaction Expenses', importance: 'optional' as const },
  { field: 'indemnificationCap', label: 'Indemnification Cap', importance: 'important' as const },
  { field: 'indemnificationBasket', label: 'Indemnification Basket', importance: 'optional' as const },
  { field: 'earnoutAmount', label: 'Earnout Amount', importance: 'optional' as const },
];

const PARTY_FIELDS = [
  { field: 'buyer', label: 'Buyer Party', importance: 'critical' as const },
  { field: 'seller', label: 'Seller Party', importance: 'critical' as const },
  { field: 'escrow_agent', label: 'Escrow Agent', importance: 'important' as const },
  { field: 'buyer_counsel', label: 'Buyer Counsel', importance: 'optional' as const },
  { field: 'seller_counsel', label: 'Seller Counsel', importance: 'optional' as const },
];

const TIMELINE_FIELDS = [
  { field: 'signingDate', label: 'Signing Date', importance: 'important' as const },
  { field: 'expectedClosingDate', label: 'Expected Closing', importance: 'critical' as const },
  { field: 'escrowReleaseDate', label: 'Escrow Release', importance: 'optional' as const },
  { field: 'dueDiligenceEnd', label: 'DD End Date', importance: 'optional' as const },
];

function getImportanceScore(importance: 'critical' | 'important' | 'optional'): number {
  switch (importance) {
    case 'critical': return 10;
    case 'important': return 5;
    case 'optional': return 2;
  }
}

function hasValue(value: any): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'number') return !isNaN(value) && value !== 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

export function useDataQualityScore(
  dealSetup: DealSetupData,
  extractions: ExtractionResult[],
  recipients: Recipient[]
): DataQualityResult {
  return useMemo(() => {
    const allFields: FieldScore[] = [];
    const categories: CategoryScore[] = [];

    // Merge all extracted metadata
    const mergedMetadata: Record<string, any> = {};
    const mergedFinancials: Record<string, any> = {};
    const mergedTimeline: Record<string, any> = {};
    const mergedConditions: Record<string, any> = {};
    const allParties: Party[] = [];

    extractions.forEach(ext => {
      if (ext.extractedData.dealMetadata) {
        Object.entries(ext.extractedData.dealMetadata).forEach(([k, v]) => {
          if (hasValue(v) && !hasValue(mergedMetadata[k])) {
            mergedMetadata[k] = v;
          }
        });
      }
      if (ext.extractedData.financials) {
        Object.entries(ext.extractedData.financials).forEach(([k, v]) => {
          if (hasValue(v) && !hasValue(mergedFinancials[k])) {
            mergedFinancials[k] = v;
          }
        });
      }
      if (ext.extractedData.timeline) {
        Object.entries(ext.extractedData.timeline).forEach(([k, v]) => {
          if (hasValue(v) && !hasValue(mergedTimeline[k])) {
            mergedTimeline[k] = v;
          }
        });
      }
      if (ext.extractedData.conditions) {
        Object.entries(ext.extractedData.conditions).forEach(([k, v]) => {
          if (hasValue(v) && !hasValue(mergedConditions[k])) {
            mergedConditions[k] = v;
          }
        });
      }
      if (ext.extractedData.parties) {
        allParties.push(...ext.extractedData.parties);
      }
    });

    // Also include deal setup data
    Object.entries(dealSetup).forEach(([k, v]) => {
      if (hasValue(v) && !hasValue(mergedMetadata[k])) {
        mergedMetadata[k] = v;
      }
    });

    // Score Deal fields
    const dealFields: FieldScore[] = DEAL_FIELDS.map(def => ({
      field: def.field,
      label: def.label,
      category: 'deal' as const,
      importance: def.importance,
      status: hasValue(mergedMetadata[def.field]) ? 'complete' : 'missing',
      value: mergedMetadata[def.field],
    }));
    allFields.push(...dealFields);

    const dealScore = dealFields.reduce((sum, f) => 
      sum + (f.status === 'complete' ? getImportanceScore(f.importance) : 0), 0);
    const dealMaxScore = dealFields.reduce((sum, f) => sum + getImportanceScore(f.importance), 0);

    categories.push({
      category: 'deal',
      label: 'Deal Information',
      score: dealScore,
      maxScore: dealMaxScore,
      percentage: dealMaxScore > 0 ? Math.round((dealScore / dealMaxScore) * 100) : 0,
      fields: dealFields,
      criticalMissing: dealFields.filter(f => f.importance === 'critical' && f.status === 'missing').length,
      importantMissing: dealFields.filter(f => f.importance === 'important' && f.status === 'missing').length,
    });

    // Score Recipients (average across all recipients)
    if (recipients.length > 0) {
      let totalRecipientScore = 0;
      let totalRecipientMaxScore = 0;
      const recipientFieldScores: FieldScore[] = [];

      recipients.forEach((recipient, idx) => {
        RECIPIENT_FIELDS.forEach(def => {
          const value = (recipient as any)[def.field];
          const isComplete = hasValue(value);
          totalRecipientScore += isComplete ? getImportanceScore(def.importance) : 0;
          totalRecipientMaxScore += getImportanceScore(def.importance);

          // Only add missing critical/important fields to highlight
          if (!isComplete && def.importance !== 'optional') {
            recipientFieldScores.push({
              field: `${def.field}_${idx}`,
              label: `${recipient.name}: ${def.label}`,
              category: 'recipient',
              importance: def.importance,
              status: 'missing',
              value: undefined,
            });
          }
        });
      });

      // Add summary fields for display
      const recipientCriticalMissing = recipientFieldScores.filter(f => f.importance === 'critical').length;
      const recipientImportantMissing = recipientFieldScores.filter(f => f.importance === 'important').length;

      categories.push({
        category: 'recipient',
        label: `Recipients (${recipients.length})`,
        score: totalRecipientScore,
        maxScore: totalRecipientMaxScore,
        percentage: totalRecipientMaxScore > 0 ? Math.round((totalRecipientScore / totalRecipientMaxScore) * 100) : 0,
        fields: recipientFieldScores,
        criticalMissing: recipientCriticalMissing,
        importantMissing: recipientImportantMissing,
      });

      allFields.push(...recipientFieldScores);
    }

    // Score Financial fields
    const financialFields: FieldScore[] = FINANCIAL_FIELDS.map(def => ({
      field: def.field,
      label: def.label,
      category: 'financial' as const,
      importance: def.importance,
      status: hasValue(mergedFinancials[def.field]) ? 'complete' : 'missing',
      value: mergedFinancials[def.field],
    }));
    allFields.push(...financialFields);

    const finScore = financialFields.reduce((sum, f) => 
      sum + (f.status === 'complete' ? getImportanceScore(f.importance) : 0), 0);
    const finMaxScore = financialFields.reduce((sum, f) => sum + getImportanceScore(f.importance), 0);

    categories.push({
      category: 'financial',
      label: 'Financial Details',
      score: finScore,
      maxScore: finMaxScore,
      percentage: finMaxScore > 0 ? Math.round((finScore / finMaxScore) * 100) : 0,
      fields: financialFields,
      criticalMissing: financialFields.filter(f => f.importance === 'critical' && f.status === 'missing').length,
      importantMissing: financialFields.filter(f => f.importance === 'important' && f.status === 'missing').length,
    });

    // Score Parties
    const partyRoles = new Set(allParties.map(p => p.role));
    const partyFields: FieldScore[] = PARTY_FIELDS.map(def => ({
      field: def.field,
      label: def.label,
      category: 'party' as const,
      importance: def.importance,
      status: partyRoles.has(def.field as any) ? 'complete' : 'missing',
    }));
    allFields.push(...partyFields);

    const partyScore = partyFields.reduce((sum, f) => 
      sum + (f.status === 'complete' ? getImportanceScore(f.importance) : 0), 0);
    const partyMaxScore = partyFields.reduce((sum, f) => sum + getImportanceScore(f.importance), 0);

    categories.push({
      category: 'party',
      label: 'Deal Parties',
      score: partyScore,
      maxScore: partyMaxScore,
      percentage: partyMaxScore > 0 ? Math.round((partyScore / partyMaxScore) * 100) : 0,
      fields: partyFields,
      criticalMissing: partyFields.filter(f => f.importance === 'critical' && f.status === 'missing').length,
      importantMissing: partyFields.filter(f => f.importance === 'important' && f.status === 'missing').length,
    });

    // Score Timeline
    const timelineFields: FieldScore[] = TIMELINE_FIELDS.map(def => ({
      field: def.field,
      label: def.label,
      category: 'timeline' as const,
      importance: def.importance,
      status: hasValue(mergedTimeline[def.field]) || 
              (def.field === 'expectedClosingDate' && hasValue(dealSetup.expectedCloseDate)) 
              ? 'complete' : 'missing',
      value: mergedTimeline[def.field],
    }));
    allFields.push(...timelineFields);

    const timeScore = timelineFields.reduce((sum, f) => 
      sum + (f.status === 'complete' ? getImportanceScore(f.importance) : 0), 0);
    const timeMaxScore = timelineFields.reduce((sum, f) => sum + getImportanceScore(f.importance), 0);

    categories.push({
      category: 'timeline',
      label: 'Timeline',
      score: timeScore,
      maxScore: timeMaxScore,
      percentage: timeMaxScore > 0 ? Math.round((timeScore / timeMaxScore) * 100) : 0,
      fields: timelineFields,
      criticalMissing: timelineFields.filter(f => f.importance === 'critical' && f.status === 'missing').length,
      importantMissing: timelineFields.filter(f => f.importance === 'important' && f.status === 'missing').length,
    });

    // Calculate overall score
    const totalScore = categories.reduce((sum, c) => sum + c.score, 0);
    const totalMaxScore = categories.reduce((sum, c) => sum + c.maxScore, 0);
    const overallPercentage = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;

    // Determine grade
    let grade: 'A' | 'B' | 'C' | 'D' | 'F';
    let gradeColor: string;
    if (overallPercentage >= 90) { grade = 'A'; gradeColor = 'text-success'; }
    else if (overallPercentage >= 80) { grade = 'B'; gradeColor = 'text-success'; }
    else if (overallPercentage >= 70) { grade = 'C'; gradeColor = 'text-warning'; }
    else if (overallPercentage >= 60) { grade = 'D'; gradeColor = 'text-warning'; }
    else { grade = 'F'; gradeColor = 'text-destructive'; }

    // Collect missing critical and important fields
    const criticalMissing = allFields.filter(f => f.importance === 'critical' && f.status === 'missing');
    const importantMissing = allFields.filter(f => f.importance === 'important' && f.status === 'missing');

    // Determine blockers for approval
    const blockers: string[] = [];
    
    // Check for critical deal fields
    const missingDealCritical = dealFields.filter(f => f.importance === 'critical' && f.status === 'missing');
    if (missingDealCritical.length > 0) {
      blockers.push(`Missing critical deal information: ${missingDealCritical.map(f => f.label).join(', ')}`);
    }

    // Check for recipients with missing bank info
    const recipientsWithoutBank = recipients.filter(r => !r.bankName || !r.routingNumber || !r.accountNumber);
    if (recipientsWithoutBank.length > 0) {
      blockers.push(`${recipientsWithoutBank.length} recipient(s) missing bank details for wire transfer`);
    }

    // Check for recipients without amounts
    const recipientsWithoutAmounts = recipients.filter(r => !r.grossAmount && !r.netPayment);
    if (recipientsWithoutAmounts.length > 0) {
      blockers.push(`${recipientsWithoutAmounts.length} recipient(s) missing payment amounts`);
    }

    const isApprovalReady = blockers.length === 0 && recipients.length > 0;

    return {
      overallScore: totalScore,
      overallPercentage,
      grade,
      gradeColor,
      categories,
      criticalMissing,
      importantMissing,
      isApprovalReady,
      blockers,
    };
  }, [dealSetup, extractions, recipients]);
}