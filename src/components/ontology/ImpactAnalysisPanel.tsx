import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Zap, AlertTriangle, TrendingUp, TrendingDown, Calculator, ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useOntologyAI, ImpactAnalysisResult } from '@/hooks/useOntologyAI';
import type { OntologyObject } from '@/lib/ontology/types';

interface ImpactAnalysisPanelProps {
  object: OntologyObject;
  dealId: string;
  onClose: () => void;
  onHighlightObjects?: (objectIds: string[]) => void;
}

export function ImpactAnalysisPanel({
  object,
  dealId,
  onClose,
  onHighlightObjects,
}: ImpactAnalysisPanelProps) {
  const [proposedChanges, setProposedChanges] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ImpactAnalysisResult | null>(null);
  const [showCalculationChain, setShowCalculationChain] = useState(false);

  const { analyzeImpact, isProcessing, error } = useOntologyAI(dealId);

  const handleAnalyze = async () => {
    const parsedChanges: Record<string, unknown> = {};
    Object.entries(proposedChanges).forEach(([key, value]) => {
      // Try to parse as number, otherwise keep as string
      const numValue = parseFloat(value);
      parsedChanges[key] = isNaN(numValue) ? value : numValue;
    });

    const analysisResult = await analyzeImpact(object.id, parsedChanges);
    setResult(analysisResult);

    // Highlight affected objects
    if (analysisResult?.impactedObjects) {
      onHighlightObjects?.(analysisResult.impactedObjects.map(o => o.objectId));
    }
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'critical': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'high': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'medium': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default: return 'bg-green-500/20 text-green-400 border-green-500/30';
    }
  };

  // Get editable fields based on object type
  const getEditableFields = (): string[] => {
    switch (object.type) {
      case 'deal':
        return ['purchasePrice', 'escrowPercentage', 'perSharePrice'];
      case 'recipient':
        return ['totalShares', 'ownershipPercentage', 'grossProceeds'];
      case 'waterfall_tier':
        return ['tierAmount', 'amountRemaining'];
      default:
        return [];
    }
  };

  const editableFields = getEditableFields();

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      className="fixed right-0 top-0 bottom-0 w-[420px] bg-card border-l border-border shadow-2xl z-50 flex flex-col"
    >
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-amber-500/20">
              <Zap className="h-4 w-4 text-amber-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Impact Analysis</h3>
              <p className="text-xs text-muted-foreground">What happens if you change this?</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Object info */}
        <div className="p-3 rounded-lg bg-muted/50 border border-border">
          <Badge variant="outline" className="text-xs mb-2">
            {object.type.replace(/_/g, ' ')}
          </Badge>
          <p className="text-sm font-medium">
            {(object as any).name || (object as any).legalName || (object as any).tierName || object.id}
          </p>
        </div>
      </div>

      <ScrollArea className="flex-1 p-4">
        {/* Proposed Changes Form */}
        <div className="mb-6">
          <h4 className="text-sm font-medium mb-3">Proposed Changes</h4>
          {editableFields.length > 0 ? (
            <div className="space-y-3">
              {editableFields.map((field) => (
                <div key={field}>
                  <label className="text-xs text-muted-foreground capitalize block mb-1">
                    {field.replace(/([A-Z])/g, ' $1').trim()}
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder={`Current: ${(object as any)[field] || 'N/A'}`}
                      value={proposedChanges[field] || ''}
                      onChange={(e) => setProposedChanges(prev => ({ ...prev, [field]: e.target.value }))}
                      className="h-9"
                    />
                  </div>
                </div>
              ))}
              <Button
                onClick={handleAnalyze}
                disabled={isProcessing || Object.keys(proposedChanges).filter(k => proposedChanges[k]).length === 0}
                className="w-full mt-2"
              >
                {isProcessing ? 'Analyzing...' : 'Analyze Impact'}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No editable fields for this object type.
            </p>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 mb-4">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Results */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {/* Summary */}
              <div className="p-4 rounded-lg bg-muted/50 border border-border">
                <p className="text-sm font-medium mb-3">{result.summary}</p>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2 rounded-lg bg-background">
                    <span className="text-xs text-muted-foreground">Value Change</span>
                    <p className={`text-lg font-bold ${result.totalValueChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {result.totalValueChange >= 0 ? '+' : ''}${result.totalValueChange.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-2 rounded-lg bg-background">
                    <span className="text-xs text-muted-foreground">Recipients Affected</span>
                    <p className="text-lg font-bold">{result.recipientsAffected}</p>
                  </div>
                </div>

                <div className="mt-3">
                  <Badge variant="outline" className={getRiskColor(result.riskLevel)}>
                    {result.riskLevel.toUpperCase()} RISK
                  </Badge>
                </div>
              </div>

              {/* Warnings */}
              {result.warnings.length > 0 && (
                <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-400" />
                    <span className="text-sm font-medium text-yellow-400">Warnings</span>
                  </div>
                  <ul className="space-y-1">
                    {result.warnings.map((warning, i) => (
                      <li key={i} className="text-xs text-yellow-300">{warning}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Impacted Objects */}
              <div>
                <h4 className="text-sm font-medium mb-2">Impacted Objects ({result.impactedObjects.length})</h4>
                <div className="space-y-2">
                  {result.impactedObjects.map((impact, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-lg border border-border bg-background"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Badge variant="outline" className="text-xs">
                          {impact.objectType.replace(/_/g, ' ')}
                        </Badge>
                        <div className="flex items-center gap-1">
                          {impact.changeAmount >= 0 ? (
                            <TrendingUp className="h-3 w-3 text-green-400" />
                          ) : (
                            <TrendingDown className="h-3 w-3 text-red-400" />
                          )}
                          <span className={`text-xs font-medium ${impact.changeAmount >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {impact.changePercent.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {impact.field}: {String(impact.currentValue)} → {String(impact.newValue)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">{impact.reason}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Calculation Chain */}
              {result.calculationChain.length > 0 && (
                <Collapsible open={showCalculationChain} onOpenChange={setShowCalculationChain}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" className="w-full justify-between">
                      <div className="flex items-center gap-2">
                        <Calculator className="h-4 w-4" />
                        <span className="text-sm">Calculation Chain</span>
                      </div>
                      {showCalculationChain ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="mt-2 space-y-2">
                      {result.calculationChain.map((step, i) => (
                        <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-muted/30">
                          <span className="text-xs font-mono text-muted-foreground">{i + 1}.</span>
                          <span className="text-xs">{step}</span>
                        </div>
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </ScrollArea>
    </motion.div>
  );
}
