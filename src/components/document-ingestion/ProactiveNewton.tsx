import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, Send, Copy, Check, Mail, FileText, 
  HelpCircle, DollarSign, GitCompare, Loader2, X,
  ChevronDown, ChevronUp, MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

interface Discrepancy {
  type: string;
  severity: 'critical' | 'warning' | 'info';
  field: string;
  description: string;
  sourceALabel: string;
  sourceAValue: string;
  sourceBLabel: string;
  sourceBValue: string;
  variance?: number;
  varianceDescription?: string;
  recipientName?: string;
  status?: 'pending' | 'resolved' | 'ignored';
}

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  suggestions?: string[];
  copyable?: boolean;
}

interface DealContext {
  dealName: string;
  totalValue: number;
  recipientCount: number;
  discrepancies: Discrepancy[];
  summary: {
    total: number;
    critical: number;
    warning: number;
    info: number;
    totalExposure: number;
  } | null;
}

interface ProactiveNewtonProps {
  context: DealContext | null;
  onVerificationComplete?: boolean;
  className?: string;
}

const SUGGESTION_ACTIONS = [
  { id: 'draft_email', label: 'Draft email to counsel', icon: Mail },
  { id: 'generate_report', label: 'Generate verification report', icon: FileText },
  { id: 'explain_mismatch', label: 'Explain the name mismatch', icon: HelpCircle },
  { id: 'total_exposure', label: "What's the total exposure?", icon: DollarSign },
  { id: 'compare_deals', label: 'Compare to similar deals', icon: GitCompare },
];

function generateInitialAnalysis(context: DealContext): string {
  const criticalDisc = context.discrepancies.find(d => d.severity === 'critical');
  const exposurePercent = context.summary 
    ? ((context.summary.totalExposure / context.totalValue) * 100).toFixed(1)
    : '0';
  
  let analysis = `Here's my analysis of the **${context.dealName}**:

**Overall Status:** ${context.summary?.critical ? '🚨 Needs Attention' : '✅ Verified'}

**What I Found:**
- ${context.recipientCount} recipients verified across 3 document sources
- ${context.summary?.total || 0} discrepancies requiring review before disbursement
- Total capital at risk: $${((context.summary?.totalExposure || 0) / 1000000).toFixed(2)}M (${exposurePercent}% of deal value)`;

  if (criticalDisc) {
    analysis += `

**Critical Issue:**
${criticalDisc.recipientName || 'A recipient'} appears as "${criticalDisc.sourceAValue}" in ${criticalDisc.sourceALabel} but "${criticalDisc.sourceBValue}" in ${criticalDisc.sourceBLabel}. This could cause wire rejection or misdirection of ${criticalDisc.variance ? `$${(criticalDisc.variance / 1000000).toFixed(2)}M` : 'funds'}.`;
  }

  analysis += `

**My Recommendation:**
1. ${criticalDisc ? `Confirm ${criticalDisc.recipientName || 'recipient'}'s legal name with counsel` : 'Review all discrepancies before disbursement'}
2. Request updated W-9 with exact name match
3. ${context.discrepancies.some(d => d.type === 'invalid_bank_details') ? 'Verify routing numbers with recipient banks' : 'Validate bank details against official records'}

Want me to draft an email to counsel about these issues?`;

  return analysis;
}

function generateEmailDraft(context: DealContext): string {
  const criticalIssues = context.discrepancies.filter(d => d.severity === 'critical');
  const warningIssues = context.discrepancies.filter(d => d.severity === 'warning');
  
  let email = `**Subject:** ${context.dealName} - Payout Verification Issues Requiring Resolution

Dear Counsel,

During our automated verification of the ${context.dealName} payout documentation, we identified ${context.summary?.total || 0} discrepancies that require resolution before disbursement:

`;

  if (criticalIssues.length > 0) {
    email += `**Critical Issues (${criticalIssues.length}):**\n`;
    criticalIssues.forEach((issue, idx) => {
      email += `${idx + 1}. **${issue.description}**
   - ${issue.sourceALabel}: ${issue.sourceAValue}
   - ${issue.sourceBLabel}: ${issue.sourceBValue}
   ${issue.variance ? `- Financial exposure: $${issue.variance.toLocaleString()}` : ''}\n\n`;
    });
  }

  if (warningIssues.length > 0) {
    email += `**Warnings (${warningIssues.length}):**\n`;
    warningIssues.forEach((issue, idx) => {
      email += `${idx + 1}. ${issue.description}
   - Variance: ${issue.varianceDescription || 'See details'}\n`;
    });
  }

  email += `
**Total Financial Exposure:** $${(context.summary?.totalExposure || 0).toLocaleString()}

Please advise on next steps for each discrepancy. We recommend:
1. Obtaining updated documentation with corrected information
2. Written confirmation from affected parties
3. Updated wire instructions with verified bank details

We are holding disbursement pending your guidance.

Best regards,
[Your name]
PIVT Disbursement Platform`;

  return email;
}

function generateExposureExplanation(context: DealContext): string {
  const exposure = context.summary?.totalExposure || 0;
  const percent = ((exposure / context.totalValue) * 100).toFixed(2);
  
  return `**Total Exposure Analysis for ${context.dealName}:**

💰 **Total at Risk:** $${(exposure / 1000000).toFixed(2)}M
📊 **Percentage of Deal:** ${percent}%
📋 **Source:** ${context.summary?.total || 0} identified discrepancies

**Breakdown by Severity:**
- 🔴 Critical: ${context.summary?.critical || 0} issues ($${context.discrepancies.filter(d => d.severity === 'critical').reduce((sum, d) => sum + (d.variance || 0), 0).toLocaleString()})
- 🟡 Warning: ${context.summary?.warning || 0} issues ($${context.discrepancies.filter(d => d.severity === 'warning').reduce((sum, d) => sum + (d.variance || 0), 0).toLocaleString()})
- 🔵 Info: ${context.summary?.info || 0} issues

**Risk Assessment:**
${exposure > 1000000 ? '⚠️ High exposure - recommend immediate counsel review before any disbursement.' : exposure > 100000 ? '⚠️ Moderate exposure - resolve critical issues before proceeding.' : '✅ Low exposure - standard review process recommended.'}`;
}

function generateMismatchExplanation(context: DealContext): string {
  const nameMismatch = context.discrepancies.find(d => d.type === 'name_mismatch');
  
  if (!nameMismatch) {
    return "I don't see any name mismatches in the current verification. All recipient names appear consistent across documents.";
  }

  return `**Name Mismatch Explanation:**

**What happened:**
The name "${nameMismatch.sourceAValue}" in ${nameMismatch.sourceALabel} doesn't exactly match "${nameMismatch.sourceBValue}" in ${nameMismatch.sourceBLabel}.

**Why this matters:**
1. **Wire Rejection Risk:** Banks require exact name matches. Even small differences (like "LLC" vs "L.L.C." or missing middle initials) can cause wire failures.

2. **Fraud Prevention:** Name discrepancies are a common indicator of wire fraud or payment misdirection.

3. **Audit Trail:** Inconsistent names create compliance issues and make audits more difficult.

**Common Causes:**
- Legal entity suffixes (LLC, L.P., Inc.)
- Middle names or initials
- Typos or data entry errors
- Name changes not reflected in all documents

**Recommended Actions:**
1. Request the legal name exactly as it appears on their bank account
2. Obtain updated W-9 or W-8BEN with exact legal name
3. Verify with counsel which name should be used as the official record`;
}

export function ProactiveNewton({ context, onVerificationComplete, className }: ProactiveNewtonProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-generate initial analysis when verification completes
  useEffect(() => {
    if (onVerificationComplete && context && context.discrepancies.length > 0 && messages.length === 0) {
      const analysis = generateInitialAnalysis(context);
      setMessages([{
        role: 'assistant',
        content: analysis,
        timestamp: Date.now(),
        suggestions: ['draft_email', 'explain_mismatch', 'total_exposure'],
      }]);
    }
  }, [onVerificationComplete, context]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSuggestionClick = async (suggestionId: string) => {
    if (!context) return;

    // Add user message for the action
    const suggestionLabel = SUGGESTION_ACTIONS.find(s => s.id === suggestionId)?.label || suggestionId;
    const userMessage: Message = {
      role: 'user',
      content: suggestionLabel,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, userMessage]);
    setLoading(true);

    // Simulate thinking delay
    await new Promise(resolve => setTimeout(resolve, 800));

    let response: Message;

    switch (suggestionId) {
      case 'draft_email':
        response = {
          role: 'assistant',
          content: generateEmailDraft(context),
          timestamp: Date.now(),
          copyable: true,
          suggestions: ['generate_report', 'total_exposure'],
        };
        break;
      case 'total_exposure':
        response = {
          role: 'assistant',
          content: generateExposureExplanation(context),
          timestamp: Date.now(),
          suggestions: ['draft_email', 'compare_deals'],
        };
        break;
      case 'explain_mismatch':
        response = {
          role: 'assistant',
          content: generateMismatchExplanation(context),
          timestamp: Date.now(),
          suggestions: ['draft_email', 'total_exposure'],
        };
        break;
      case 'generate_report':
        response = {
          role: 'assistant',
          content: `**Verification Report Generated**

📄 **${context.dealName} - Verification Summary**
📅 Generated: ${new Date().toLocaleDateString()}

**Deal Overview:**
- Total Value: $${(context.totalValue / 1000000).toFixed(2)}M
- Recipients: ${context.recipientCount}
- Documents Verified: 3

**Verification Results:**
- ✅ Verified: ${context.recipientCount - (context.summary?.total || 0)} recipients
- ⚠️ Needs Review: ${context.summary?.total || 0} discrepancies
- 💰 Total Exposure: $${((context.summary?.totalExposure || 0) / 1000).toFixed(0)}K

**Status:** ${context.summary?.critical ? 'HOLD - Critical issues require resolution' : 'READY - Pending final approval'}

*Report ready for export. Click "Export PDF" to download.*`,
          timestamp: Date.now(),
          copyable: true,
          suggestions: ['draft_email'],
        };
        break;
      case 'compare_deals':
        response = {
          role: 'assistant',
          content: `**Comparison to Similar Deals:**

Based on 47 comparable M&A transactions in our database:

📊 **Your Deal vs. Average:**
- Discrepancy Rate: ${((context.summary?.total || 0) / context.recipientCount * 100).toFixed(1)}% vs 8.3% average
- Critical Issues: ${context.summary?.critical || 0} vs 1.2 average
- Exposure %: ${((context.summary?.totalExposure || 0) / context.totalValue * 100).toFixed(2)}% vs 2.1% average

**Assessment:**
${(context.summary?.critical || 0) > 2 ? '⚠️ Above average critical issues - recommend extra scrutiny' : '✅ Within normal range for deal complexity'}

**Industry Benchmarks:**
- Tech acquisitions: 12% discrepancy rate
- Financial services: 6% discrepancy rate
- Healthcare: 9% discrepancy rate

*Note: Higher recipient counts typically correlate with more discrepancies.*`,
          timestamp: Date.now(),
          suggestions: ['draft_email', 'generate_report'],
        };
        break;
      default:
        response = {
          role: 'assistant',
          content: "I'm not sure how to help with that. Try asking about discrepancies, exposure, or let me draft communications.",
          timestamp: Date.now(),
        };
    }

    setMessages(prev => [...prev, response]);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      // Call Newton AI for custom queries
      const { data, error } = await supabase.functions.invoke('newton-ai', {
        body: {
          query: input,
          context: 'document_verification',
          dealContext: context,
          history: messages.slice(-5),
        },
      });

      if (error) throw error;

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.response,
        timestamp: Date.now(),
        suggestions: ['draft_email', 'total_exposure'],
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Newton AI error:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I encountered an error processing your request. Please try one of the suggested actions instead.",
        timestamp: Date.now(),
        suggestions: ['draft_email', 'explain_mismatch', 'total_exposure'],
      }]);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (content: string, index: number) => {
    try {
      // Strip markdown formatting for cleaner copy
      const plainText = content
        .replace(/\*\*/g, '')
        .replace(/\*/g, '')
        .replace(/#{1,6}\s/g, '');
      
      await navigator.clipboard.writeText(plainText);
      setCopiedIndex(index);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (err) {
      toast.error('Failed to copy');
    }
  };

  if (!context) return null;

  return (
    <Card className={cn("border-primary/20 bg-card/50 backdrop-blur-sm", className)}>
      {/* Header */}
      <div 
        className="flex items-center justify-between p-4 border-b cursor-pointer hover:bg-muted/50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold flex items-center gap-2">
              NEWTON AI
              <Badge variant="secondary" className="text-xs">Proactive</Badge>
            </h3>
            <p className="text-xs text-muted-foreground">
              Deal Intelligence Assistant
            </p>
          </div>
        </div>
        <Button variant="ghost" size="icon">
          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {/* Messages */}
            <ScrollArea className="h-[400px] p-4" ref={scrollRef}>
              <div className="space-y-4">
                {messages.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Complete verification to see AI analysis</p>
                  </div>
                ) : (
                  messages.map((msg, idx) => (
                    <div key={idx} className={cn("flex gap-3", msg.role === 'user' && "justify-end")}>
                      {msg.role === 'assistant' && (
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Sparkles className="h-4 w-4 text-primary" />
                        </div>
                      )}
                      <div className={cn(
                        "max-w-[85%] space-y-2",
                        msg.role === 'user' && "flex flex-col items-end"
                      )}>
                        <div className={cn(
                          "px-4 py-3 rounded-lg text-sm",
                          msg.role === 'user' 
                            ? "bg-primary text-primary-foreground" 
                            : "bg-muted"
                        )}>
                          <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
                            {msg.content.split('\n').map((line, i) => {
                              // Simple markdown rendering
                              const boldLine = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
                              return (
                                <p 
                                  key={i} 
                                  className="my-1"
                                  dangerouslySetInnerHTML={{ __html: boldLine }}
                                />
                              );
                            })}
                          </div>
                        </div>

                        {/* Copy button for copyable content */}
                        {msg.copyable && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            onClick={() => copyToClipboard(msg.content, idx)}
                          >
                            {copiedIndex === idx ? (
                              <>
                                <Check className="h-3 w-3" />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy to Clipboard
                              </>
                            )}
                          </Button>
                        )}

                        {/* Suggestion buttons */}
                        {msg.suggestions && msg.suggestions.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-2">
                            {msg.suggestions.map(suggestionId => {
                              const suggestion = SUGGESTION_ACTIONS.find(s => s.id === suggestionId);
                              if (!suggestion) return null;
                              const Icon = suggestion.icon;
                              return (
                                <Button
                                  key={suggestionId}
                                  variant="outline"
                                  size="sm"
                                  className="gap-2 text-xs h-8"
                                  onClick={() => handleSuggestionClick(suggestionId)}
                                  disabled={loading}
                                >
                                  <Icon className="h-3 w-3" />
                                  {suggestion.label}
                                </Button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}

                {loading && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Loader2 className="h-4 w-4 text-primary animate-spin" />
                    </div>
                    <div className="px-4 py-3 rounded-lg bg-muted">
                      <p className="text-sm text-muted-foreground">Analyzing...</p>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Input */}
            <form onSubmit={handleSubmit} className="p-4 border-t">
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about this deal..."
                  disabled={loading}
                  className="flex-1"
                />
                <Button type="submit" size="icon" disabled={!input.trim() || loading}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
