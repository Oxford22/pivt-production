import { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Check, X, HelpCircle, Loader2, Link2, Unlink } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useOntologyAI, ResolutionResult } from '@/hooks/useOntologyAI';

interface PotentialMatch {
  id: string;
  name: string;
  sources?: string[];
  type: string;
}

interface EntityResolutionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dealId: string;
  newValue: string;
  context?: Record<string, unknown>;
  potentialMatches: PotentialMatch[];
  onResolved: (matchedId: string | null, isNewEntity: boolean) => void;
}

export function EntityResolutionDialog({
  open,
  onOpenChange,
  dealId,
  newValue,
  context,
  potentialMatches,
  onResolved,
}: EntityResolutionDialogProps) {
  const [result, setResult] = useState<ResolutionResult | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<string | null>(null);

  const { resolveEntity, isProcessing, error } = useOntologyAI(dealId);

  const handleAnalyze = async () => {
    const resolution = await resolveEntity(newValue, potentialMatches, context);
    setResult(resolution);
    if (resolution?.bestMatch) {
      setSelectedMatch(resolution.bestMatch);
    }
  };

  const handleConfirm = () => {
    onResolved(selectedMatch, !selectedMatch);
    onOpenChange(false);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'bg-green-500';
    if (confidence >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Entity Resolution
          </DialogTitle>
          <DialogDescription>
            Determine if this is a new entity or matches an existing one
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* New Value */}
          <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
            <span className="text-xs text-muted-foreground">New Data Extracted</span>
            <p className="text-lg font-semibold mt-1">"{newValue}"</p>
            {context && Object.keys(context).length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.entries(context).slice(0, 3).map(([key, value]) => (
                  <Badge key={key} variant="outline" className="text-xs">
                    {key}: {String(value).substring(0, 20)}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Potential Matches */}
          <div>
            <h4 className="text-sm font-medium mb-2">
              Potential Matches ({potentialMatches.length})
            </h4>
            <div className="space-y-2">
              {potentialMatches.map((match) => (
                <motion.div
                  key={match.id}
                  whileHover={{ scale: 1.01 }}
                  onClick={() => setSelectedMatch(selectedMatch === match.id ? null : match.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedMatch === match.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-muted-foreground'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{match.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {match.type.replace(/_/g, ' ')}
                      </p>
                    </div>
                    {selectedMatch === match.id && (
                      <Check className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  {match.sources && match.sources.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {match.sources.map((source, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {source}
                        </Badge>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </div>

          {/* AI Analysis */}
          {!result && (
            <Button
              onClick={handleAnalyze}
              disabled={isProcessing}
              variant="outline"
              className="w-full"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing with AI...
                </>
              ) : (
                <>
                  <HelpCircle className="h-4 w-4 mr-2" />
                  Let AI Analyze Matches
                </>
              )}
            </Button>
          )}

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          {/* AI Result */}
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-lg bg-muted/50 border border-border"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium">AI Analysis</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Confidence</span>
                  <Progress 
                    value={result.confidence} 
                    className={`w-16 h-2 ${getConfidenceColor(result.confidence)}`}
                  />
                  <span className="text-xs font-medium">{result.confidence}%</span>
                </div>
              </div>

              <p className="text-sm mb-3">{result.reasoning}</p>

              {result.evidenceFor.length > 0 && (
                <div className="mb-2">
                  <span className="text-xs text-green-400 font-medium">Evidence For Match:</span>
                  <ul className="mt-1 space-y-1">
                    {result.evidenceFor.map((e, i) => (
                      <li key={i} className="text-xs text-green-300 flex items-start gap-1">
                        <Check className="h-3 w-3 shrink-0 mt-0.5" />
                        {e}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.evidenceAgainst.length > 0 && (
                <div className="mb-2">
                  <span className="text-xs text-red-400 font-medium">Evidence Against:</span>
                  <ul className="mt-1 space-y-1">
                    {result.evidenceAgainst.map((e, i) => (
                      <li key={i} className="text-xs text-red-300 flex items-start gap-1">
                        <X className="h-3 w-3 shrink-0 mt-0.5" />
                        {e}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.suggestedVerification && (
                <div className="mt-3 p-2 rounded bg-amber-500/10 border border-amber-500/20">
                  <span className="text-xs text-amber-400 font-medium">Suggested Verification:</span>
                  <p className="text-xs text-amber-300 mt-1">{result.suggestedVerification}</p>
                </div>
              )}

              {result.bestMatch && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => setSelectedMatch(result.bestMatch)}
                >
                  <Link2 className="h-3 w-3 mr-1" />
                  Select AI's Recommendation
                </Button>
              )}
            </motion.div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setSelectedMatch(null);
                handleConfirm();
              }}
              className="flex-1"
            >
              <Unlink className="h-4 w-4 mr-2" />
              Create as New
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={!selectedMatch}
              className="flex-1"
            >
              <Link2 className="h-4 w-4 mr-2" />
              Link to Selected
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
