import React from 'react';
import { AlertTriangle, AlertCircle, Info, CheckCircle, ChevronDown, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MockInsight } from '@/data/closingOSMockData';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { formatDistanceToNow } from 'date-fns';

interface IntelligenceFeedProps {
  insights: MockInsight[];
  onAction?: (insightId: string, action: string) => void;
}

const severityConfig = {
  critical: { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-400', label: 'CRITICAL' },
  high: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-400', label: 'HIGH' },
  medium: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400', label: 'MEDIUM' },
  low: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400', label: 'LOW' },
};

const typeConfig = {
  blocker: { icon: AlertTriangle, color: 'text-red-400' },
  warning: { icon: AlertCircle, color: 'text-amber-400' },
  info: { icon: Info, color: 'text-blue-400' },
  success: { icon: CheckCircle, color: 'text-emerald-400' },
};

const sourceIcons: Record<string, string> = {
  'Carta': '📊',
  'Plaid': '🏦',
  'DocuSign': '✍️',
  'Alloy': '🔐',
  'Documents': '📄',
  'OFAC': '🛡️',
  'Compliance': '⚖️',
  'Tax Docs': '📋',
};

export const IntelligenceFeed: React.FC<IntelligenceFeedProps> = ({ insights, onAction }) => {
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  const sortedInsights = [...insights].sort((a, b) => {
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    if (severityOrder[a.severity] !== severityOrder[b.severity]) {
      return severityOrder[a.severity] - severityOrder[b.severity];
    }
    return b.timestamp.getTime() - a.timestamp.getTime();
  });

  return (
    <div className="h-full flex flex-col bg-slate-900/50 border-l border-slate-800">
      <div className="p-4 border-b border-slate-800">
        <h3 className="text-sm font-medium text-white flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          Intelligence Feed
        </h3>
        <p className="text-xs text-slate-500 mt-1">AI-generated insights & blockers</p>
      </div>
      
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-3">
          {sortedInsights.map((insight) => {
            const severity = severityConfig[insight.severity];
            const type = typeConfig[insight.type];
            const TypeIcon = type.icon;
            const isExpanded = expandedId === insight.id;

            return (
              <Collapsible
                key={insight.id}
                open={isExpanded}
                onOpenChange={(open) => setExpandedId(open ? insight.id : null)}
              >
                <div className={cn(
                  "rounded-lg border p-3 transition-all",
                  severity.bg,
                  severity.border,
                  insight.status === 'resolved' && "opacity-50"
                )}>
                  {/* Header */}
                  <div className="flex items-start gap-2">
                    <TypeIcon className={cn("h-4 w-4 mt-0.5 flex-shrink-0", type.color)} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={cn(
                          "px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider",
                          severity.bg, severity.text
                        )}>
                          {severity.label}
                        </span>
                        <span className="text-xs text-slate-500 font-mono">
                          {sourceIcons[insight.sourceSystem] || '📌'} {insight.sourceSystem}
                        </span>
                        <span className="text-xs text-slate-600">
                          {formatDistanceToNow(insight.timestamp, { addSuffix: true })}
                        </span>
                      </div>
                      <h4 className="text-sm text-white mt-1.5 font-medium leading-tight">
                        {insight.title}
                      </h4>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {insight.description}
                      </p>
                    </div>
                  </div>

                  {/* Causal Chain */}
                  {insight.causalChain.length > 0 && (
                    <CollapsibleTrigger asChild>
                      <button className="flex items-center gap-1 mt-3 text-xs text-slate-500 hover:text-slate-300 transition-colors">
                        <ChevronDown className={cn(
                          "h-3 w-3 transition-transform",
                          isExpanded && "rotate-180"
                        )} />
                        <span>Root Cause Analysis</span>
                      </button>
                    </CollapsibleTrigger>
                  )}

                  <CollapsibleContent>
                    <div className="mt-2 pl-4 space-y-1">
                      {insight.causalChain.map((step, idx) => (
                        <div
                          key={idx}
                          className="relative pl-3 py-1 text-xs text-slate-400 border-l-2 border-slate-700"
                        >
                          <span className="absolute left-[-5px] top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-slate-700" />
                          <span>{step.description}</span>
                          {step.systemSource && (
                            <span className="ml-1 text-slate-600">[{step.systemSource}]</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </CollapsibleContent>

                  {/* Actions */}
                  {insight.recommendedActions.length > 0 && insight.status !== 'resolved' && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {insight.recommendedActions.map((action, idx) => (
                        <Button
                          key={idx}
                          size="sm"
                          variant={action.type === 'primary' ? 'default' : 'outline'}
                          className={cn(
                            "h-7 text-xs",
                            action.type === 'primary'
                              ? "bg-slate-700 hover:bg-slate-600 text-white"
                              : "border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800"
                          )}
                          onClick={() => onAction?.(insight.id, action.label)}
                        >
                          {action.label}
                        </Button>
                      ))}
                    </div>
                  )}

                  {insight.status === 'resolved' && (
                    <div className="flex items-center gap-1 mt-2 text-xs text-emerald-400">
                      <CheckCircle className="h-3 w-3" />
                      <span>Resolved</span>
                    </div>
                  )}
                </div>
              </Collapsible>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
};
