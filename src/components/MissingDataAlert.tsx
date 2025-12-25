import { AlertTriangle, CheckCircle2, FileText, Users, DollarSign, Calendar, Building2, Upload, Copy, Merge } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MissingField {
  field: string;
  label: string;
  severity: 'critical' | 'warning' | 'info';
  suggestedDocuments: string[];
  icon: React.ElementType;
}

interface Recipient {
  name: string;
  email?: string;
  amount?: number;
  percentage?: number;
  shares?: number;
  shareClass?: string;
  vestingStatus?: string;
  type?: string;
  taxWithholding?: number;
}

interface ExtractedData {
  dealName?: string;
  totalConsideration?: number;
  closingDate?: string;
  parties?: { name: string; role: string }[];
  waterfallTiers?: { name: string; type: string; amount: number }[];
  recipients?: Recipient[];
}

interface DuplicateGroup {
  type: 'name' | 'email' | 'similar';
  recipients: Recipient[];
  reason: string;
}

interface MissingDataAlertProps {
  data: ExtractedData | null;
  onUploadMore?: () => void;
  onMergeRecipients?: (mergedRecipient: Recipient, removedNames: string[]) => void;
}

// Merge multiple recipients into one, combining their data
export function mergeRecipients(recipients: Recipient[]): Recipient {
  if (recipients.length === 0) return { name: '' };
  if (recipients.length === 1) return { ...recipients[0] };
  
  // Use the longest/most complete name
  const bestName = recipients.reduce((best, r) => 
    r.name.length > best.length ? r.name : best, recipients[0].name
  );
  
  // Find best email (non-example.com preferred)
  const bestEmail = recipients.find(r => r.email && !r.email.includes('@example.com'))?.email 
    || recipients.find(r => r.email)?.email;
  
  // Sum amounts if multiple have amounts, otherwise take first available
  const amounts = recipients.filter(r => r.amount).map(r => r.amount!);
  const bestAmount = amounts.length > 1 ? amounts[0] : amounts[0]; // Take first, don't sum (might be duplicates)
  
  // Sum percentages if they're clearly different allocations, otherwise take highest
  const percentages = recipients.filter(r => r.percentage).map(r => r.percentage!);
  const bestPercentage = percentages.length > 0 ? Math.max(...percentages) : undefined;
  
  // Sum shares
  const shares = recipients.filter(r => r.shares).map(r => r.shares!);
  const totalShares = shares.length > 0 ? shares.reduce((sum, s) => sum + s, 0) : undefined;
  
  // Take first available for other fields
  const bestShareClass = recipients.find(r => r.shareClass)?.shareClass;
  const bestVestingStatus = recipients.find(r => r.vestingStatus)?.vestingStatus;
  const bestType = recipients.find(r => r.type)?.type;
  const bestTaxWithholding = recipients.find(r => r.taxWithholding)?.taxWithholding;
  
  return {
    name: bestName,
    email: bestEmail,
    amount: bestAmount,
    percentage: bestPercentage,
    shares: totalShares,
    shareClass: bestShareClass,
    vestingStatus: bestVestingStatus,
    type: bestType,
    taxWithholding: bestTaxWithholding,
  };
}

const CRITICAL_FIELDS: MissingField[] = [
  {
    field: 'dealName',
    label: 'Deal Name',
    severity: 'critical',
    suggestedDocuments: ['Merger Agreement', 'Letter of Intent', 'Term Sheet'],
    icon: Building2
  },
  {
    field: 'totalConsideration',
    label: 'Total Consideration',
    severity: 'critical',
    suggestedDocuments: ['Merger Agreement', 'Stock Purchase Agreement', 'Asset Purchase Agreement'],
    icon: DollarSign
  },
  {
    field: 'closingDate',
    label: 'Closing Date',
    severity: 'critical',
    suggestedDocuments: ['Merger Agreement', 'Letter of Intent', 'Term Sheet'],
    icon: Calendar
  },
  {
    field: 'recipients',
    label: 'Recipients / Shareholders',
    severity: 'critical',
    suggestedDocuments: ['Cap Table', 'Shareholder List', 'Waterfall Schedule', 'Excel Spreadsheet'],
    icon: Users
  },
  {
    field: 'waterfallTiers',
    label: 'Waterfall Tiers',
    severity: 'warning',
    suggestedDocuments: ['Waterfall Schedule', 'Payment Allocation', 'Merger Agreement Exhibits'],
    icon: DollarSign
  },
  {
    field: 'parties',
    label: 'Transaction Parties',
    severity: 'warning',
    suggestedDocuments: ['Merger Agreement', 'Letter of Intent', 'Signature Pages'],
    icon: FileText
  }
];

// Normalize name for comparison
function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[.,\-']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Calculate similarity between two strings (Levenshtein-based)
function similarityScore(str1: string, str2: string): number {
  const s1 = str1.toLowerCase();
  const s2 = str2.toLowerCase();
  
  if (s1 === s2) return 1;
  if (s1.length === 0 || s2.length === 0) return 0;
  
  // Check if one contains the other
  if (s1.includes(s2) || s2.includes(s1)) return 0.85;
  
  // Check word overlap
  const words1 = s1.split(/\s+/);
  const words2 = s2.split(/\s+/);
  const commonWords = words1.filter(w => words2.includes(w));
  const wordOverlap = (commonWords.length * 2) / (words1.length + words2.length);
  
  if (wordOverlap >= 0.5) return wordOverlap;
  
  // Simple Levenshtein for short strings
  const maxLen = Math.max(s1.length, s2.length);
  if (maxLen <= 20) {
    const matrix: number[][] = [];
    for (let i = 0; i <= s1.length; i++) {
      matrix[i] = [i];
      for (let j = 1; j <= s2.length; j++) {
        if (i === 0) {
          matrix[i][j] = j;
        } else {
          const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
          matrix[i][j] = Math.min(
            matrix[i - 1][j] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j - 1] + cost
          );
        }
      }
    }
    return 1 - matrix[s1.length][s2.length] / maxLen;
  }
  
  return 0;
}

// Detect potential duplicate recipients
export function detectDuplicateRecipients(recipients: Recipient[]): DuplicateGroup[] {
  if (!recipients || recipients.length < 2) return [];
  
  const duplicates: DuplicateGroup[] = [];
  const processedPairs = new Set<string>();
  
  // Check for exact email matches
  const emailGroups = new Map<string, Recipient[]>();
  for (const r of recipients) {
    if (r.email && !r.email.includes('@example.com')) {
      const email = r.email.toLowerCase().trim();
      if (!emailGroups.has(email)) {
        emailGroups.set(email, []);
      }
      emailGroups.get(email)!.push(r);
    }
  }
  
  for (const [email, group] of emailGroups) {
    if (group.length > 1) {
      duplicates.push({
        type: 'email',
        recipients: group,
        reason: `Same email: ${email}`
      });
      group.forEach((r, i) => {
        group.slice(i + 1).forEach(r2 => {
          processedPairs.add(`${r.name}|${r2.name}`);
        });
      });
    }
  }
  
  // Check for exact name matches
  const nameGroups = new Map<string, Recipient[]>();
  for (const r of recipients) {
    const normalized = normalizeName(r.name);
    if (!nameGroups.has(normalized)) {
      nameGroups.set(normalized, []);
    }
    nameGroups.get(normalized)!.push(r);
  }
  
  for (const [, group] of nameGroups) {
    if (group.length > 1) {
      const pairKey = `${group[0].name}|${group[1].name}`;
      if (!processedPairs.has(pairKey)) {
        duplicates.push({
          type: 'name',
          recipients: group,
          reason: 'Exact name match'
        });
        group.forEach((r, i) => {
          group.slice(i + 1).forEach(r2 => {
            processedPairs.add(`${r.name}|${r2.name}`);
          });
        });
      }
    }
  }
  
  // Check for similar names (fuzzy matching)
  for (let i = 0; i < recipients.length; i++) {
    for (let j = i + 1; j < recipients.length; j++) {
      const r1 = recipients[i];
      const r2 = recipients[j];
      const pairKey = `${r1.name}|${r2.name}`;
      
      if (processedPairs.has(pairKey)) continue;
      
      const similarity = similarityScore(r1.name, r2.name);
      
      if (similarity >= 0.7 && similarity < 1) {
        duplicates.push({
          type: 'similar',
          recipients: [r1, r2],
          reason: `Similar names (${Math.round(similarity * 100)}% match)`
        });
        processedPairs.add(pairKey);
      }
    }
  }
  
  return duplicates;
}

function checkFieldMissing(data: ExtractedData | null, field: string): boolean {
  if (!data) return true;
  
  switch (field) {
    case 'dealName':
      return !data.dealName || data.dealName.trim() === '';
    case 'totalConsideration':
      return !data.totalConsideration || data.totalConsideration <= 0;
    case 'closingDate':
      return !data.closingDate || data.closingDate.trim() === '';
    case 'recipients':
      return !data.recipients || data.recipients.length === 0;
    case 'waterfallTiers':
      return !data.waterfallTiers || data.waterfallTiers.length === 0;
    case 'parties':
      return !data.parties || data.parties.length === 0;
    default:
      return false;
  }
}

function checkRecipientsComplete(recipients: ExtractedData['recipients']): { complete: number; incomplete: number; missingEmails: number; missingAmounts: number } {
  if (!recipients || recipients.length === 0) {
    return { complete: 0, incomplete: 0, missingEmails: 0, missingAmounts: 0 };
  }
  
  let missingEmails = 0;
  let missingAmounts = 0;
  
  for (const r of recipients) {
    if (!r.email || r.email.includes('@example.com')) missingEmails++;
    if (!r.amount && !r.percentage) missingAmounts++;
  }
  
  const incomplete = missingEmails > 0 || missingAmounts > 0 ? 1 : 0;
  return { 
    complete: recipients.length - incomplete, 
    incomplete, 
    missingEmails, 
    missingAmounts 
  };
}

export function MissingDataAlert({ data, onUploadMore, onMergeRecipients }: MissingDataAlertProps) {
  // Detect duplicate recipients
  const duplicates = data?.recipients ? detectDuplicateRecipients(data.recipients) : [];
  
  const missingFields = CRITICAL_FIELDS.filter(f => checkFieldMissing(data, f.field));
  const criticalMissing = missingFields.filter(f => f.severity === 'critical');
  const warningMissing = missingFields.filter(f => f.severity === 'warning');
  
  // Check recipient data completeness
  const recipientStatus = data?.recipients ? checkRecipientsComplete(data.recipients) : null;
  const hasIncompleteRecipients = recipientStatus && (recipientStatus.missingEmails > 0 || recipientStatus.missingAmounts > 0);
  
  // Collect unique suggested documents
  const suggestedDocs = new Set<string>();
  missingFields.forEach(f => f.suggestedDocuments.forEach(d => suggestedDocs.add(d)));

  const handleMerge = (dup: DuplicateGroup) => {
    if (!onMergeRecipients) return;
    const merged = mergeRecipients(dup.recipients);
    const removedNames = dup.recipients.slice(1).map(r => r.name);
    onMergeRecipients(merged, removedNames);
  };
  
  if (missingFields.length === 0 && !hasIncompleteRecipients && duplicates.length === 0) {
    return (
      <Card className="border-success/30 bg-success/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="font-medium text-success">All Critical Fields Extracted</p>
              <p className="text-sm text-muted-foreground">
                Deal is ready to be created with {data?.recipients?.length || 0} recipients
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show success with warnings if only duplicates found
  if (missingFields.length === 0 && !hasIncompleteRecipients && duplicates.length > 0) {
    return (
      <Card className="border-orange-500/30 bg-orange-500/5">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-orange-500/20 flex items-center justify-center">
              <Copy className="w-5 h-5 text-orange-600" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-orange-700">Review Potential Duplicates</p>
              <p className="text-sm text-muted-foreground">
                {duplicates.length} potential duplicate recipient{duplicates.length > 1 ? 's' : ''} detected
              </p>
            </div>
            {onMergeRecipients && duplicates.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="border-orange-500/50 text-orange-700 hover:bg-orange-500/10"
                onClick={() => duplicates.forEach(dup => handleMerge(dup))}
              >
                <Merge className="w-3.5 h-3.5 mr-1.5" />
                Merge All
              </Button>
            )}
          </div>
          <div className="space-y-2 pl-[52px]">
            {duplicates.slice(0, 4).map((dup, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs p-2 bg-background/50 rounded border border-orange-500/20">
                <div className="flex-1">
                  <p className="font-medium text-orange-700">{dup.reason}</p>
                  <p className="mt-0.5 text-muted-foreground">{dup.recipients.map(r => r.name).join(' ↔ ')}</p>
                </div>
                {onMergeRecipients && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-orange-700 hover:bg-orange-500/10"
                    onClick={() => handleMerge(dup)}
                  >
                    <Merge className="w-3 h-3 mr-1" />
                    Merge
                  </Button>
                )}
              </div>
            ))}
            {duplicates.length > 4 && (
              <p className="text-xs text-muted-foreground">+{duplicates.length - 4} more</p>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn(
      "border-2",
      criticalMissing.length > 0 ? "border-destructive/50 bg-destructive/5" : "border-amber-500/50 bg-amber-500/5"
    )}>
      <CardContent className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
            criticalMissing.length > 0 ? "bg-destructive/20" : "bg-amber-500/20"
          )}>
            <AlertTriangle className={cn(
              "w-5 h-5",
              criticalMissing.length > 0 ? "text-destructive" : "text-amber-500"
            )} />
          </div>
          <div className="flex-1">
            <p className={cn(
              "font-semibold",
              criticalMissing.length > 0 ? "text-destructive" : "text-amber-600"
            )}>
              {criticalMissing.length > 0 
                ? `${criticalMissing.length} Critical Field${criticalMissing.length > 1 ? 's' : ''} Missing`
                : 'Some Data May Be Incomplete'}
            </p>
            <p className="text-sm text-muted-foreground mt-0.5">
              Upload additional documents to complete the extraction
            </p>
          </div>
        </div>

        {/* Missing Fields List */}
        <div className="space-y-2">
          {criticalMissing.map(field => (
            <div key={field.field} className="flex items-center gap-2 p-2 rounded-md bg-destructive/10">
              <field.icon className="w-4 h-4 text-destructive" />
              <span className="text-sm font-medium text-destructive">{field.label}</span>
              <Badge variant="destructive" className="ml-auto text-xs">Required</Badge>
            </div>
          ))}
          
          {warningMissing.map(field => (
            <div key={field.field} className="flex items-center gap-2 p-2 rounded-md bg-amber-500/10">
              <field.icon className="w-4 h-4 text-amber-600" />
              <span className="text-sm font-medium text-amber-700">{field.label}</span>
              <Badge variant="outline" className="ml-auto text-xs border-amber-500/50 text-amber-600">Recommended</Badge>
            </div>
          ))}

          {/* Incomplete recipient data */}
          {hasIncompleteRecipients && (
            <div className="p-2 rounded-md bg-amber-500/10 space-y-1">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-600" />
                <span className="text-sm font-medium text-amber-700">Incomplete Recipient Data</span>
              </div>
              <div className="ml-6 text-xs text-muted-foreground space-y-0.5">
                {recipientStatus!.missingEmails > 0 && (
                  <p>• {recipientStatus!.missingEmails} recipient{recipientStatus!.missingEmails > 1 ? 's' : ''} missing email addresses</p>
                )}
                {recipientStatus!.missingAmounts > 0 && (
                  <p>• {recipientStatus!.missingAmounts} recipient{recipientStatus!.missingAmounts > 1 ? 's' : ''} missing payment amounts</p>
                )}
              </div>
            </div>
          )}

          {/* Duplicate recipients warning */}
          {duplicates.length > 0 && (
            <div className="p-2 rounded-md bg-orange-500/10 space-y-2">
              <div className="flex items-center gap-2">
                <Copy className="w-4 h-4 text-orange-600" />
                <span className="text-sm font-medium text-orange-700">
                  {duplicates.length} Potential Duplicate{duplicates.length > 1 ? 's' : ''} Found
                </span>
                {onMergeRecipients && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto h-6 px-2 text-xs text-orange-700 hover:bg-orange-500/10"
                    onClick={() => duplicates.forEach(dup => handleMerge(dup))}
                  >
                    <Merge className="w-3 h-3 mr-1" />
                    Merge All
                  </Button>
                )}
                {!onMergeRecipients && (
                  <Badge variant="outline" className="ml-auto text-xs border-orange-500/50 text-orange-600">Review</Badge>
                )}
              </div>
              <div className="space-y-1.5">
                {duplicates.slice(0, 3).map((dup, idx) => (
                  <div key={idx} className="ml-6 flex items-center gap-2 text-xs p-1.5 bg-background/50 rounded">
                    <div className="flex-1">
                      <p className="font-medium text-orange-700">{dup.reason}</p>
                      <p className="mt-0.5 text-muted-foreground">
                        {dup.recipients.map(r => r.name).join(' ↔ ')}
                      </p>
                    </div>
                    {onMergeRecipients && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-orange-700 hover:bg-orange-500/10"
                        onClick={() => handleMerge(dup)}
                      >
                        <Merge className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                ))}
                {duplicates.length > 3 && (
                  <p className="ml-6 text-xs text-muted-foreground">
                    +{duplicates.length - 3} more potential duplicates
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Suggested Documents */}
        {suggestedDocs.size > 0 && (
          <div className="pt-3 border-t border-border/50">
            <p className="text-xs font-medium text-muted-foreground mb-2">
              Suggested documents to upload:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {Array.from(suggestedDocs).slice(0, 6).map(doc => (
                <Badge key={doc} variant="secondary" className="text-xs">
                  <FileText className="w-3 h-3 mr-1" />
                  {doc}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Upload More Button */}
        {onUploadMore && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onUploadMore}
            className="w-full mt-2"
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload More Documents
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function getValidationSummary(data: ExtractedData | null): {
  isValid: boolean;
  criticalMissing: number;
  warningMissing: number;
  recipientCompleteness: number;
  duplicateCount: number;
} {
  const missingFields = CRITICAL_FIELDS.filter(f => checkFieldMissing(data, f.field));
  const criticalMissing = missingFields.filter(f => f.severity === 'critical').length;
  const warningMissing = missingFields.filter(f => f.severity === 'warning').length;
  
  const recipientStatus = data?.recipients ? checkRecipientsComplete(data.recipients) : null;
  const recipientCompleteness = recipientStatus && data?.recipients?.length 
    ? Math.round(((data.recipients.length - recipientStatus.missingEmails - recipientStatus.missingAmounts / 2) / data.recipients.length) * 100)
    : 0;

  const duplicates = data?.recipients ? detectDuplicateRecipients(data.recipients) : [];

  return {
    isValid: criticalMissing === 0,
    criticalMissing,
    warningMissing,
    recipientCompleteness,
    duplicateCount: duplicates.length
  };
}