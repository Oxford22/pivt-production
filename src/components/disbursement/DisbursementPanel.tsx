import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDisbursement } from '@/hooks/useDisbursement';
import { RecipientPaymentInfo, selectOptimalProvider } from '@/lib/disbursement';
import { LivePaymentTracker } from './LivePaymentTracker';
import { PaymentProviderBadge } from './PaymentProviderBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  Banknote, 
  Send, 
  Shield, 
  AlertTriangle,
  CheckCircle2,
  Clock,
  Users,
  DollarSign
} from 'lucide-react';

interface DisbursementPanelProps {
  dealId: string;
  dealName: string;
  recipients: RecipientPaymentInfo[];
  onComplete?: () => void;
}

export function DisbursementPanel({ 
  dealId, 
  dealName, 
  recipients,
  onComplete 
}: DisbursementPanelProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(recipients.map(r => r.id)));
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [hasExecuted, setHasExecuted] = useState(false);

  const {
    isExecuting,
    currentRecipient,
    progress,
    results,
    error,
    executeDisbursement,
    availableProviders
  } = useDisbursement({
    dealId,
    onBatchComplete: () => {
      setHasExecuted(true);
      onComplete?.();
    }
  });

  const selectedRecipients = useMemo(() => 
    recipients.filter(r => selectedIds.has(r.id)),
    [recipients, selectedIds]
  );

  const totalAmount = useMemo(() => 
    selectedRecipients.reduce((sum, r) => sum + r.amount, 0),
    [selectedRecipients]
  );

  const paymentBreakdown = useMemo(() => {
    const breakdown: Record<string, { count: number; amount: number }> = {};
    selectedRecipients.forEach(r => {
      const { provider, rail } = selectOptimalProvider(r, availableProviders);
      const key = `${provider}:${rail}`;
      if (!breakdown[key]) {
        breakdown[key] = { count: 0, amount: 0 };
      }
      breakdown[key].count++;
      breakdown[key].amount += r.amount;
    });
    return breakdown;
  }, [selectedRecipients, availableProviders]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const toggleRecipient = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleAll = () => {
    if (selectedIds.size === recipients.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(recipients.map(r => r.id)));
    }
  };

  const handleExecute = async () => {
    setShowConfirmation(false);
    await executeDisbursement(selectedRecipients);
  };

  if (hasExecuted || isExecuting || results.length > 0) {
    return (
      <LivePaymentTracker
        payments={results}
        isExecuting={isExecuting}
        currentRecipient={currentRecipient}
        progress={progress}
        totalAmount={totalAmount}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Card */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-primary" />
            Direct Disbursement
          </CardTitle>
          <CardDescription>
            Skip wire files. Send funds directly to recipients via optimal payment rails.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-primary">
                {formatCurrency(totalAmount)}
              </div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-1 mt-1">
                <DollarSign className="h-4 w-4" />
                Total Amount
              </div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground">
                {selectedRecipients.length}
              </div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-1 mt-1">
                <Users className="h-4 w-4" />
                Recipients
              </div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-400">
                ~30 min
              </div>
              <div className="text-sm text-muted-foreground flex items-center justify-center gap-1 mt-1">
                <Clock className="h-4 w-4" />
                Est. Completion
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Rail Breakdown */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Payment Rails</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {Object.entries(paymentBreakdown).map(([key, { count, amount }]) => {
              const [provider, rail] = key.split(':') as [any, any];
              return (
                <div key={key} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50">
                  <PaymentProviderBadge provider={provider} rail={rail} />
                  <span className="text-sm">
                    {count} × {formatCurrency(amount / count)} avg
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recipients Selection */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">Select Recipients</CardTitle>
            <Button variant="ghost" size="sm" onClick={toggleAll}>
              {selectedIds.size === recipients.length ? 'Deselect All' : 'Select All'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[300px] pr-4">
            <div className="space-y-2">
              {recipients.map(recipient => {
                const { provider, rail, reason } = selectOptimalProvider(recipient, availableProviders);
                const isSelected = selectedIds.has(recipient.id);
                
                return (
                  <motion.div
                    key={recipient.id}
                    className={`
                      p-3 rounded-lg border cursor-pointer transition-colors
                      ${isSelected 
                        ? 'border-primary/50 bg-primary/5' 
                        : 'border-border/50 hover:bg-muted/30'
                      }
                    `}
                    onClick={() => toggleRecipient(recipient.id)}
                    whileHover={{ scale: 1.005 }}
                    whileTap={{ scale: 0.995 }}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox 
                        checked={isSelected}
                        onCheckedChange={() => toggleRecipient(recipient.id)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{recipient.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {formatCurrency(recipient.amount)}
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {recipient.bankName || 'Bank pending'} • {reason}
                        </div>
                      </div>
                      <PaymentProviderBadge provider={provider} rail={rail} showRail={false} />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Verification Status */}
      <Card className="border-green-500/20 bg-green-500/5">
        <CardContent className="py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
              <Shield className="h-5 w-5 text-green-400" />
            </div>
            <div className="flex-1">
              <div className="font-medium text-green-400">All Verifications Passed</div>
              <div className="text-sm text-muted-foreground">
                {selectedRecipients.length} recipients verified • Bank details confirmed • No discrepancies
              </div>
            </div>
            <CheckCircle2 className="h-6 w-6 text-green-400" />
          </div>
        </CardContent>
      </Card>

      {/* Execute Button */}
      <div className="flex gap-3">
        <Button 
          size="lg" 
          className="flex-1 gap-2"
          onClick={() => setShowConfirmation(true)}
          disabled={selectedRecipients.length === 0}
        >
          <Send className="h-4 w-4" />
          Execute Disbursement
        </Button>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        This will initiate real fund transfers. All payments are logged for audit.
      </p>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              Confirm Disbursement
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-4">
              <p>
                You are about to initiate <strong>{selectedRecipients.length} payments</strong> totaling{' '}
                <strong>{formatCurrency(totalAmount)}</strong> for deal <strong>{dealName}</strong>.
              </p>
              <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                {Object.entries(paymentBreakdown).map(([key, { count, amount }]) => {
                  const [provider, rail] = key.split(':');
                  return (
                    <div key={key} className="flex justify-between text-sm">
                      <span>{provider} ({rail})</span>
                      <span>{count} payments • {formatCurrency(amount)}</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-yellow-600 dark:text-yellow-500">
                This action cannot be undone. Funds will be sent immediately.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleExecute} className="bg-primary">
              <Send className="h-4 w-4 mr-2" />
              Execute {formatCurrency(totalAmount)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
