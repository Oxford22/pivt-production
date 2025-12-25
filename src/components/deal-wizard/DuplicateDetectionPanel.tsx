import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Users, 
  GitMerge, 
  AlertTriangle, 
  Loader2, 
  Check, 
  X,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Eye,
  Link2,
  Unlink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { Recipient } from "./types";
import { supabase } from "@/integrations/supabase/client";

interface DuplicateGroup {
  id: string;
  recipients: Recipient[];
  confidence: number;
  matchType: 'exact_email' | 'similar_name' | 'ai_matched';
  aiAnalysis?: {
    reasoning: string;
    evidenceFor: string[];
    evidenceAgainst: string[];
    suggestedMerge: string | null;
  };
  status: 'pending' | 'merged' | 'dismissed';
}

interface DuplicateDetectionPanelProps {
  recipients: Recipient[];
  dealId: string;
  onMergeRecipients: (keepId: string, mergeIds: string[]) => void;
  onDismissGroup: (groupId: string) => void;
}

// Fuzzy name similarity using Levenshtein distance
function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  
  return dp[m][n];
}

function similarityScore(str1: string, str2: string): number {
  const maxLen = Math.max(str1.length, str2.length);
  if (maxLen === 0) return 1;
  const distance = levenshteinDistance(str1.toLowerCase(), str2.toLowerCase());
  return (maxLen - distance) / maxLen;
}

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const DuplicateDetectionPanel = ({
  recipients,
  dealId,
  onMergeRecipients,
  onDismissGroup
}: DuplicateDetectionPanelProps) => {
  const [duplicateGroups, setDuplicateGroups] = useState<DuplicateGroup[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingGroupId, setAnalyzingGroupId] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [selectedRecipient, setSelectedRecipient] = useState<Record<string, string>>({});

  // Detect potential duplicates on mount
  useEffect(() => {
    detectDuplicates();
  }, [recipients]);

  const detectDuplicates = useCallback(() => {
    const groups: DuplicateGroup[] = [];
    const processed = new Set<string>();

    recipients.forEach((r1, i) => {
      if (processed.has(r1.id)) return;

      const matches: Recipient[] = [r1];

      recipients.forEach((r2, j) => {
        if (i >= j || processed.has(r2.id)) return;

        // Check for exact email match
        if (r1.email && r2.email && r1.email.toLowerCase() === r2.email.toLowerCase()) {
          matches.push(r2);
          processed.add(r2.id);
          return;
        }

        // Check for exact normalized name match
        const name1 = normalizeName(r1.name);
        const name2 = normalizeName(r2.name);
        if (name1 === name2 && name1.length > 2) {
          matches.push(r2);
          processed.add(r2.id);
          return;
        }

        // Check for similar names (threshold: 85%)
        const similarity = similarityScore(name1, name2);
        if (similarity >= 0.85) {
          matches.push(r2);
          processed.add(r2.id);
        }
      });

      if (matches.length > 1) {
        processed.add(r1.id);
        
        // Determine match type
        const hasEmailMatch = matches.some((m, idx) => 
          matches.some((m2, idx2) => 
            idx !== idx2 && m.email && m2.email && m.email.toLowerCase() === m2.email.toLowerCase()
          )
        );

        groups.push({
          id: crypto.randomUUID(),
          recipients: matches,
          confidence: hasEmailMatch ? 95 : 
            Math.round(matches.reduce((acc, m1) => 
              Math.max(acc, ...matches.filter(m2 => m2.id !== m1.id)
                .map(m2 => similarityScore(normalizeName(m1.name), normalizeName(m2.name)) * 100)
              ), 0)),
          matchType: hasEmailMatch ? 'exact_email' : 'similar_name',
          status: 'pending'
        });
      }
    });

    setDuplicateGroups(groups);
    
    // Auto-select the best recipient for each group
    const selections: Record<string, string> = {};
    groups.forEach(group => {
      // Prefer merged sources, then most complete data
      const best = group.recipients.sort((a, b) => {
        if (a.source === 'merged' && b.source !== 'merged') return -1;
        if (b.source === 'merged' && a.source !== 'merged') return 1;
        
        // Count filled fields
        const countFields = (r: Recipient) => 
          [r.email, r.bankName, r.grossAmount, r.shares].filter(Boolean).length;
        return countFields(b) - countFields(a);
      })[0];
      selections[group.id] = best.id;
    });
    setSelectedRecipient(selections);
  }, [recipients]);

  const analyzeWithAI = async (group: DuplicateGroup) => {
    setAnalyzingGroupId(group.id);
    setIsAnalyzing(true);

    try {
      const { data, error } = await supabase.functions.invoke('ontology-ai', {
        body: {
          action: 'resolve-duplicates',
          dealId,
          data: {
            recipients: group.recipients.map(r => ({
              id: r.id,
              name: r.name,
              email: r.email,
              source: r.source,
              shares: r.shares,
              grossAmount: r.grossAmount,
              bankName: r.bankName
            }))
          }
        }
      });

      if (error) throw error;

      setDuplicateGroups(prev => prev.map(g => 
        g.id === group.id 
          ? {
              ...g,
              matchType: 'ai_matched',
              confidence: data?.result?.confidence || g.confidence,
              aiAnalysis: {
                reasoning: data?.result?.reasoning || 'AI analysis completed',
                evidenceFor: data?.result?.evidenceFor || [],
                evidenceAgainst: data?.result?.evidenceAgainst || [],
                suggestedMerge: data?.result?.bestMatch || null
              }
            }
          : g
      ));

      // Update selection if AI suggests one
      if (data?.result?.bestMatch) {
        setSelectedRecipient(prev => ({
          ...prev,
          [group.id]: data.result.bestMatch
        }));
      }
    } catch (err) {
      console.error('AI analysis failed:', err);
    } finally {
      setIsAnalyzing(false);
      setAnalyzingGroupId(null);
    }
  };

  const handleMerge = (group: DuplicateGroup) => {
    const keepId = selectedRecipient[group.id];
    const mergeIds = group.recipients.filter(r => r.id !== keepId).map(r => r.id);
    
    onMergeRecipients(keepId, mergeIds);
    
    setDuplicateGroups(prev => prev.map(g =>
      g.id === group.id ? { ...g, status: 'merged' } : g
    ));
  };

  const handleDismiss = (groupId: string) => {
    onDismissGroup(groupId);
    setDuplicateGroups(prev => prev.map(g =>
      g.id === groupId ? { ...g, status: 'dismissed' } : g
    ));
  };

  const toggleExpanded = (groupId: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  };

  const pendingGroups = duplicateGroups.filter(g => g.status === 'pending');
  const resolvedGroups = duplicateGroups.filter(g => g.status !== 'pending');

  if (duplicateGroups.length === 0) {
    return (
      <div className="p-4 rounded-xl bg-success/10 border border-success/30">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-success/20 flex items-center justify-center">
            <Check className="h-5 w-5 text-success" />
          </div>
          <div>
            <p className="font-medium text-success">No Duplicates Detected</p>
            <p className="text-sm text-muted-foreground">All {recipients.length} recipients appear to be unique</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-warning/20 flex items-center justify-center">
            <Users className="h-5 w-5 text-warning" />
          </div>
          <div>
            <p className="font-medium text-foreground">
              Potential Duplicates Found
            </p>
            <p className="text-sm text-muted-foreground">
              {pendingGroups.length} group{pendingGroups.length !== 1 ? 's' : ''} requiring review
            </p>
          </div>
        </div>
        
        {pendingGroups.length > 0 && (
          <Badge variant="outline" className="text-warning border-warning/50">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Action Required
          </Badge>
        )}
      </div>

      {/* Duplicate Groups */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {pendingGroups.map((group, index) => (
            <motion.div
              key={group.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: index * 0.05 }}
            >
              <Collapsible 
                open={expandedGroups.has(group.id)} 
                onOpenChange={() => toggleExpanded(group.id)}
              >
                <div className="bg-card border border-border/50 rounded-xl overflow-hidden">
                  {/* Group Header */}
                  <CollapsibleTrigger asChild>
                    <div className="p-4 cursor-pointer hover:bg-muted/30 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "h-8 w-8 rounded-full flex items-center justify-center text-sm font-medium",
                            group.matchType === 'ai_matched' 
                              ? "bg-primary/20 text-primary"
                              : "bg-muted text-muted-foreground"
                          )}>
                            {group.recipients.length}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground">
                                {group.recipients.map(r => r.name.split(' ')[0]).slice(0, 2).join(' / ')}
                                {group.recipients.length > 2 && ` +${group.recipients.length - 2}`}
                              </span>
                              <Badge variant="secondary" className="text-xs">
                                {group.matchType === 'exact_email' && 'Email Match'}
                                {group.matchType === 'similar_name' && 'Name Match'}
                                {group.matchType === 'ai_matched' && (
                                  <span className="flex items-center gap-1">
                                    <Sparkles className="h-3 w-3" />
                                    AI Verified
                                  </span>
                                )}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {group.recipients.map(r => r.source).filter((v, i, a) => a.indexOf(v) === i).join(', ')} sources
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Confidence</span>
                            <Progress 
                              value={group.confidence} 
                              className={cn(
                                "w-16 h-2",
                                group.confidence >= 90 ? "[&>div]:bg-success" :
                                group.confidence >= 70 ? "[&>div]:bg-warning" : "[&>div]:bg-destructive"
                              )}
                            />
                            <span className="text-xs font-medium">{group.confidence}%</span>
                          </div>
                          {expandedGroups.has(group.id) ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                      </div>
                    </div>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <div className="border-t border-border/50 p-4 space-y-4">
                      {/* Recipients to compare */}
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-muted-foreground">Select recipient to keep:</p>
                        <div className="grid gap-2">
                          {group.recipients.map(recipient => (
                            <motion.div
                              key={recipient.id}
                              whileHover={{ scale: 1.01 }}
                              onClick={() => setSelectedRecipient(prev => ({ ...prev, [group.id]: recipient.id }))}
                              className={cn(
                                "p-3 rounded-lg border cursor-pointer transition-all",
                                selectedRecipient[group.id] === recipient.id
                                  ? "border-primary bg-primary/5 shadow-sm"
                                  : "border-border/50 hover:border-muted-foreground"
                              )}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className={cn(
                                    "h-4 w-4 rounded-full border-2 flex items-center justify-center",
                                    selectedRecipient[group.id] === recipient.id
                                      ? "border-primary bg-primary"
                                      : "border-muted-foreground"
                                  )}>
                                    {selectedRecipient[group.id] === recipient.id && (
                                      <Check className="h-2.5 w-2.5 text-primary-foreground" />
                                    )}
                                  </div>
                                  <div>
                                    <p className="font-medium text-foreground">{recipient.name}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Badge variant="outline" className="text-xs capitalize">
                                        {recipient.source}
                                      </Badge>
                                      {recipient.email && (
                                        <span className="text-xs text-muted-foreground">{recipient.email}</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right text-sm">
                                  {recipient.grossAmount && (
                                    <p className="font-mono">${recipient.grossAmount.toLocaleString()}</p>
                                  )}
                                  {recipient.shares && (
                                    <p className="text-xs text-muted-foreground">{recipient.shares.toLocaleString()} shares</p>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>

                      {/* AI Analysis */}
                      {group.aiAnalysis && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-4 rounded-lg bg-muted/50 border border-border/50"
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <Sparkles className="h-4 w-4 text-primary" />
                            <span className="text-sm font-medium">AI Analysis</span>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">{group.aiAnalysis.reasoning}</p>
                          
                          {group.aiAnalysis.evidenceFor.length > 0 && (
                            <div className="mb-2">
                              <span className="text-xs text-success font-medium">Evidence for merge:</span>
                              <ul className="mt-1 space-y-1">
                                {group.aiAnalysis.evidenceFor.map((e, i) => (
                                  <li key={i} className="text-xs text-success flex items-start gap-1">
                                    <Check className="h-3 w-3 shrink-0 mt-0.5" />
                                    {e}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          
                          {group.aiAnalysis.evidenceAgainst.length > 0 && (
                            <div>
                              <span className="text-xs text-destructive font-medium">Evidence against:</span>
                              <ul className="mt-1 space-y-1">
                                {group.aiAnalysis.evidenceAgainst.map((e, i) => (
                                  <li key={i} className="text-xs text-destructive flex items-start gap-1">
                                    <X className="h-3 w-3 shrink-0 mt-0.5" />
                                    {e}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </motion.div>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-2">
                        {!group.aiAnalysis && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => analyzeWithAI(group)}
                            disabled={isAnalyzing}
                          >
                            {analyzingGroupId === group.id ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Analyzing...
                              </>
                            ) : (
                              <>
                                <Sparkles className="h-4 w-4 mr-2" />
                                Verify with AI
                              </>
                            )}
                          </Button>
                        )}
                        
                        <div className="flex-1" />
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDismiss(group.id)}
                        >
                          <Unlink className="h-4 w-4 mr-2" />
                          Keep Separate
                        </Button>
                        
                        <Button
                          size="sm"
                          onClick={() => handleMerge(group)}
                          disabled={!selectedRecipient[group.id]}
                        >
                          <GitMerge className="h-4 w-4 mr-2" />
                          Merge Recipients
                        </Button>
                      </div>
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Resolved Groups Summary */}
        {resolvedGroups.length > 0 && (
          <div className="pt-2 border-t border-border/50">
            <p className="text-sm text-muted-foreground mb-2">
              {resolvedGroups.filter(g => g.status === 'merged').length} merged, {resolvedGroups.filter(g => g.status === 'dismissed').length} dismissed
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
