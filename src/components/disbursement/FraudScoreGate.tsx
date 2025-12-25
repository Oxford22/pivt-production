import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, ShieldAlert, Shield, AlertTriangle, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface FraudFactor {
  name: string;
  score: number;
  weight: number;
  description: string;
}

interface RecipientScore {
  recipient_id: string;
  recipient_name: string;
  fraud_score: number;
  risk_level: 'low' | 'medium' | 'high';
  factors: FraudFactor[];
  can_proceed: boolean;
  requires_override: boolean;
}

interface FraudCheckResult {
  can_execute: boolean;
  blocked_count: number;
  warning_count: number;
  blocked_recipients: string[];
  warning_recipients: string[];
  results: RecipientScore[];
  message: string;
}

interface FraudScoreGateProps {
  dealId: string;
  recipientIds: string[];
  onCheckComplete: (result: FraudCheckResult) => void;
  onProceed: () => void;
}

const riskColors = {
  low: 'text-emerald-500',
  medium: 'text-amber-500',
  high: 'text-destructive',
};

const riskBgColors = {
  low: 'bg-emerald-500/10',
  medium: 'bg-amber-500/10',
  high: 'bg-destructive/10',
};

export function FraudScoreGate({ dealId, recipientIds, onCheckComplete, onProceed }: FraudScoreGateProps) {
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<FraudCheckResult | null>(null);
  const [expandedRecipient, setExpandedRecipient] = useState<string | null>(null);

  const runFraudCheck = async () => {
    setIsChecking(true);
    try {
      const { data, error } = await supabase.functions.invoke('fraud-scoring', {
        body: { 
          action: 'pre_payment_check', 
          dealId,
          recipientIds,
        },
      });

      if (error) throw error;

      setResult(data as FraudCheckResult);
      onCheckComplete(data as FraudCheckResult);

      if (data.can_execute) {
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to run fraud check');
      console.error(error);
    } finally {
      setIsChecking(false);
    }
  };

  const getScoreIcon = (score: number) => {
    if (score >= 70) return <ShieldAlert className="h-4 w-4 text-destructive" />;
    if (score >= 30) return <Shield className="h-4 w-4 text-amber-500" />;
    return <ShieldCheck className="h-4 w-4 text-emerald-500" />;
  };

  if (!result && !isChecking) {
    return (
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
        <CardContent className="p-6 text-center">
          <Shield className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="font-medium mb-2">Pre-Payment Fraud Check</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Run fraud scoring on {recipientIds.length} recipient(s) before wire execution
          </p>
          <Button onClick={runFraudCheck} className="w-full">
            Run Fraud Check
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (isChecking) {
    return (
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="text-sm">Analyzing {recipientIds.length} recipients...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!result) return null;

  return (
    <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            {result.can_execute ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            ) : (
              <XCircle className="h-4 w-4 text-destructive" />
            )}
            Fraud Check Results
          </CardTitle>
          <Badge variant={result.can_execute ? 'outline' : 'destructive'}>
            {result.can_execute ? 'Passed' : 'Blocked'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary */}
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-2 rounded-lg bg-emerald-500/10">
            <div className="text-lg font-bold text-emerald-500">
              {result.results.filter(r => r.risk_level === 'low').length}
            </div>
            <div className="text-[10px] text-muted-foreground">Low Risk</div>
          </div>
          <div className="text-center p-2 rounded-lg bg-amber-500/10">
            <div className="text-lg font-bold text-amber-500">
              {result.warning_count}
            </div>
            <div className="text-[10px] text-muted-foreground">Warnings</div>
          </div>
          <div className="text-center p-2 rounded-lg bg-destructive/10">
            <div className="text-lg font-bold text-destructive">
              {result.blocked_count}
            </div>
            <div className="text-[10px] text-muted-foreground">Blocked</div>
          </div>
        </div>

        {/* Recipient Scores */}
        <div className="space-y-2">
          {result.results.map(recipient => (
            <Collapsible
              key={recipient.recipient_id}
              open={expandedRecipient === recipient.recipient_id}
              onOpenChange={() => 
                setExpandedRecipient(
                  expandedRecipient === recipient.recipient_id ? null : recipient.recipient_id
                )
              }
            >
              <CollapsibleTrigger asChild>
                <button 
                  className={`w-full p-3 rounded-lg ${riskBgColors[recipient.risk_level]} hover:opacity-80 transition-opacity`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getScoreIcon(recipient.fraud_score)}
                      <span className="text-sm font-medium">{recipient.recipient_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-16">
                        <Progress 
                          value={recipient.fraud_score} 
                          className="h-1.5"
                        />
                      </div>
                      <span className={`text-sm font-mono ${riskColors[recipient.risk_level]}`}>
                        {recipient.fraud_score}
                      </span>
                    </div>
                  </div>
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="px-3 pb-3"
                  >
                    <div className="mt-2 space-y-1.5 pl-6">
                      {recipient.factors.length > 0 ? (
                        recipient.factors.map((factor, index) => (
                          <div 
                            key={index}
                            className="flex items-start gap-2 text-xs"
                          >
                            <AlertTriangle className="h-3 w-3 mt-0.5 text-amber-500 shrink-0" />
                            <div>
                              <span className="font-medium">{factor.description}</span>
                              <span className="text-muted-foreground ml-2">(+{factor.score})</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-muted-foreground">No risk factors detected</div>
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={runFraudCheck}
          >
            Re-check
          </Button>
          <Button
            size="sm"
            className="flex-1"
            disabled={!result.can_execute}
            onClick={onProceed}
          >
            {result.can_execute ? 'Proceed to Wire' : 'Blocked'}
          </Button>
        </div>

        {!result.can_execute && (
          <p className="text-xs text-muted-foreground text-center">
            Resolve blocked recipients before proceeding
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default FraudScoreGate;
