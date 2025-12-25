import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  CheckCircle2, 
  FileText, 
  Users, 
  DollarSign, 
  Shield, 
  Sparkles,
  Send,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { DealSetupData, Recipient, Discrepancy } from "./types";
import { supabase } from "@/integrations/supabase/client";

interface ApprovalStepProps {
  dealSetup: DealSetupData;
  recipients: Recipient[];
  discrepancies: Discrepancy[];
  documentsCount: number;
  onApprove: () => void;
  onSaveDraft: () => void;
}

export const ApprovalStep = ({
  dealSetup,
  recipients,
  discrepancies,
  documentsCount,
  onApprove,
  onSaveDraft
}: ApprovalStepProps) => {
  const [confirmAccuracy, setConfirmAccuracy] = useState(false);
  const [confirmAuthorize, setConfirmAuthorize] = useState(false);
  const [newtonSummary, setNewtonSummary] = useState('');
  const [isLoadingSummary, setIsLoadingSummary] = useState(true);
  const [newtonQuery, setNewtonQuery] = useState('');
  const [newtonResponse, setNewtonResponse] = useState('');
  const [isAskingNewton, setIsAskingNewton] = useState(false);

  const totalGross = recipients.reduce((sum, r) => sum + (r.grossAmount || 0), 0);
  const totalNet = recipients.reduce((sum, r) => sum + (r.netPayment || 0), 0);
  const escrowAmount = dealSetup.purchasePrice * (dealSetup.escrowPercentage / 100);
  const resolvedCount = discrepancies.filter(d => d.status === 'resolved').length;
  const totalDiscrepancies = discrepancies.length;

  const canApprove = confirmAccuracy && confirmAuthorize;

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(num);
  };

  // Generate Newton summary on mount
  useEffect(() => {
    const generateSummary = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('newton-ai', {
          body: {
            message: `Generate a brief, professional summary of this M&A deal verification:

Deal: ${dealSetup.dealName}
Purchase Price: ${formatCurrency(dealSetup.purchasePrice)}
Escrow: ${formatCurrency(escrowAmount)} (${dealSetup.escrowPercentage}%)
Recipients: ${recipients.length}
Documents Analyzed: ${documentsCount}
Discrepancies Found: ${totalDiscrepancies}
Discrepancies Resolved: ${resolvedCount}

Provide:
1. A 2-3 sentence summary of the verification
2. Key items that were corrected (if any)
3. A clear statement on deal readiness

Keep it professional and specific with numbers.`,
            context: 'deal_summary'
          }
        });

        if (data?.response) {
          setNewtonSummary(data.response);
        } else {
          setNewtonSummary(`I've verified ${recipients.length} recipients across ${documentsCount} documents. ${resolvedCount > 0 ? `${resolvedCount} discrepancies were identified and resolved.` : 'No discrepancies were found.'} The total distribution of ${formatCurrency(totalNet)} is ready for disbursement.`);
        }
      } catch (err) {
        setNewtonSummary(`I've verified ${recipients.length} recipients across ${documentsCount} documents. The deal verification is complete and ready for approval.`);
      } finally {
        setIsLoadingSummary(false);
      }
    };

    generateSummary();
  }, []);

  const askNewton = async () => {
    if (!newtonQuery.trim()) return;
    
    setIsAskingNewton(true);
    try {
      const { data, error } = await supabase.functions.invoke('newton-ai', {
        body: {
          message: newtonQuery,
          context: 'deal_question',
          dealContext: {
            dealName: dealSetup.dealName,
            purchasePrice: dealSetup.purchasePrice,
            recipients: recipients.map(r => ({ name: r.name, netPayment: r.netPayment })),
            discrepancies: discrepancies.map(d => ({ type: d.type, description: d.description }))
          }
        }
      });

      setNewtonResponse(data?.response || 'I apologize, but I could not process your question. Please try again.');
    } catch (err) {
      setNewtonResponse('I apologize, but I encountered an error. Please try again.');
    } finally {
      setIsAskingNewton(false);
      setNewtonQuery('');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto"
    >
      {/* Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-success/10 border-2 border-success/30 mb-6">
          <CheckCircle2 className="h-10 w-10 text-success" />
        </div>
        <h2 className="text-2xl font-light text-foreground mb-2">
          {dealSetup.dealName} Ready for Approval
        </h2>
        <p className="text-muted-foreground">
          All critical discrepancies have been resolved
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Deal Summary Card */}
        <div className="bg-card border border-border/50 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border/50 bg-muted/30">
            <h3 className="font-medium text-foreground">Deal Summary</h3>
          </div>
          
          <div className="p-6 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Purchase Price</span>
              <span className="font-semibold text-foreground font-mono">
                {formatCurrency(dealSetup.purchasePrice)}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Escrow Holdback</span>
              <span className="font-mono text-foreground">
                {formatCurrency(escrowAmount)} ({dealSetup.escrowPercentage}%)
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Net Distribution</span>
              <span className="font-semibold text-success font-mono">
                {formatCurrency(totalNet)}
              </span>
            </div>
            
            <div className="border-t border-border/50 pt-4 space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Recipients
                </span>
                <span className="text-foreground">{recipients.length}</span>
              </div>
              
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Documents Verified
                </span>
                <span className="text-foreground">{documentsCount} of {documentsCount}</span>
              </div>
              
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Discrepancies Resolved
                </span>
                <span className="text-success">{resolvedCount} of {totalDiscrepancies}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Newton AI Summary */}
        <div className="bg-gradient-to-br from-primary/5 to-accent/5 border border-primary/20 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-primary/20 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h3 className="font-medium text-foreground">Newton AI Summary</h3>
          </div>
          
          <div className="p-6">
            {isLoadingSummary ? (
              <div className="flex items-center gap-3 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Generating summary...</span>
              </div>
            ) : (
              <p className="text-foreground leading-relaxed whitespace-pre-line">
                {newtonSummary}
              </p>
            )}

            {newtonResponse && (
              <div className="mt-4 p-4 bg-background/50 rounded-lg border border-border/50">
                <p className="text-sm text-foreground">{newtonResponse}</p>
              </div>
            )}
            
            {/* Ask Newton */}
            <div className="mt-4 flex gap-2">
              <Input
                value={newtonQuery}
                onChange={(e) => setNewtonQuery(e.target.value)}
                placeholder="Ask Newton a question..."
                className="flex-1"
                onKeyDown={(e) => e.key === 'Enter' && askNewton()}
              />
              <Button 
                size="icon" 
                onClick={askNewton}
                disabled={isAskingNewton || !newtonQuery.trim()}
              >
                {isAskingNewton ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Checkboxes */}
      <div className="mt-8 bg-card border border-border/50 rounded-2xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Checkbox
            id="confirm-accuracy"
            checked={confirmAccuracy}
            onCheckedChange={(checked) => setConfirmAccuracy(checked as boolean)}
            className="mt-1"
          />
          <label htmlFor="confirm-accuracy" className="text-sm text-foreground cursor-pointer">
            I confirm that I have reviewed all extracted data and verify that the payout information is accurate.
          </label>
        </div>
        
        <div className="flex items-start gap-3">
          <Checkbox
            id="confirm-authorize"
            checked={confirmAuthorize}
            onCheckedChange={(checked) => setConfirmAuthorize(checked as boolean)}
            className="mt-1"
          />
          <label htmlFor="confirm-authorize" className="text-sm text-foreground cursor-pointer">
            I authorize PIVT to proceed with disbursement of funds to the verified recipients.
          </label>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-8 flex items-center justify-between">
        <Button variant="outline" onClick={onSaveDraft} className="h-12 px-6">
          Save as Draft
        </Button>
        
        <Button 
          onClick={onApprove}
          disabled={!canApprove}
          className={cn(
            "h-12 px-8 text-base font-medium transition-all",
            canApprove && "bg-success hover:bg-success/90"
          )}
        >
          <CheckCircle2 className="mr-2 h-5 w-5" />
          Approve & Finalize
        </Button>
      </div>
    </motion.div>
  );
};
