import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Building2, Lock, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useDealPersistence } from "@/hooks/useDealPersistence";

import { DealSetupStep } from "./DealSetupStep";
import { DocumentUploadStep } from "./DocumentUploadStep";
import { ProcessingStep } from "./ProcessingStep";
import { ReviewStep } from "./ReviewStep";
import { ApprovalStep } from "./ApprovalStep";

import { 
  WizardStep, 
  WizardState, 
  DealSetupData, 
  UploadedDocument, 
  DocumentType,
  ExtractionResult,
  Recipient,
  Discrepancy,
  WaterfallTier
} from "./types";

const STEPS: { key: WizardStep; label: string; number: number }[] = [
  { key: 'setup', label: 'Setup', number: 1 },
  { key: 'upload', label: 'Upload', number: 2 },
  { key: 'processing', label: 'Process', number: 3 },
  { key: 'review', label: 'Review', number: 4 },
  { key: 'approval', label: 'Approve', number: 5 }
];

const initialDealSetup: DealSetupData = {
  dealName: '',
  transactionType: 'stock_purchase',
  purchasePrice: 0,
  expectedCloseDate: '',
  escrowPercentage: 10,
  buyerName: '',
  targetName: ''
};

export const DealCreationWizard = () => {
  const navigate = useNavigate();
  const [dealId] = useState(() => crypto.randomUUID());
  const [userId, setUserId] = useState<string | null>(null);
  const [dealCreated, setDealCreated] = useState(false);
  const { createDeal, persistDocument, persistRecipients, persistWaterfallTiers, persistDealData, updateDealStatus } = useDealPersistence();
  
  const [state, setState] = useState<WizardState>({
    currentStep: 'setup',
    dealSetup: initialDealSetup,
    documents: [],
    extractions: [],
    recipients: [],
    discrepancies: [],
    isProcessing: false
  });

  // Collect waterfall tiers from extractions
  const [waterfallTiers, setWaterfallTiers] = useState<WaterfallTier[]>([]);

  // Get current user
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUserId(data.user.id);
      }
    });
  }, []);

  // Navigation helpers
  const goToStep = useCallback(async (step: WizardStep) => {
    // Create deal in DB when moving from setup to upload
    if (step === 'upload' && !dealCreated && userId) {
      try {
        await createDeal(dealId, state.dealSetup, userId);
        setDealCreated(true);
      } catch (err) {
        console.error('Error creating deal:', err);
        toast({
          title: "Error",
          description: "Failed to create deal. Please try again.",
          variant: "destructive"
        });
        return;
      }
    }
    setState(prev => ({ ...prev, currentStep: step }));
  }, [dealId, userId, dealCreated, state.dealSetup, createDeal]);

  // Step 1: Deal Setup handlers
  const updateDealSetup = useCallback((updates: Partial<DealSetupData>) => {
    setState(prev => ({
      ...prev,
      dealSetup: { ...prev.dealSetup, ...updates }
    }));
  }, []);

  // Step 2: Document Upload handlers
  const addDocuments = useCallback((files: File[]) => {
    const newDocs: UploadedDocument[] = files.map(file => ({
      id: crypto.randomUUID(),
      file,
      documentType: classifyDocument(file.name),
      status: 'queued',
      progress: 0
    }));
    
    setState(prev => ({
      ...prev,
      documents: [...prev.documents, ...newDocs]
    }));
  }, []);

  const removeDocument = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      documents: prev.documents.filter(d => d.id !== id)
    }));
  }, []);

  const updateDocumentType = useCallback((id: string, type: DocumentType) => {
    setState(prev => ({
      ...prev,
      documents: prev.documents.map(d => 
        d.id === id ? { ...d, documentType: type } : d
      )
    }));
  }, []);

  // Step 3: Processing handlers
  const handleDocumentProcessed = useCallback(async (docId: string, result: ExtractionResult) => {
    // Update local state
    setState(prev => ({
      ...prev,
      documents: prev.documents.map(d =>
        d.id === docId ? { ...d, status: 'completed', progress: 100, extractionResult: result } : d
      ),
      extractions: [...prev.extractions, result]
    }));

    // Collect waterfall tiers from extractions
    if (result.extractedData.waterfallTiers) {
      setWaterfallTiers(prev => [...prev, ...result.extractedData.waterfallTiers!]);
    }

    // Persist document to database
    if (userId) {
      const doc = state.documents.find(d => d.id === docId);
      if (doc) {
        try {
          await persistDocument(dealId, { ...doc, status: 'completed' }, result, userId);
          
          // Persist recipients immediately during processing (not just at approval)
          if (result.extractedData.recipients && result.extractedData.recipients.length > 0) {
            const recipientRecords = result.extractedData.recipients.map(r => ({
              id: crypto.randomUUID(),
              name: r.name,
              email: r.email,
              type: r.type,
              shares: r.shares,
              ownershipPercentage: r.ownershipPercentage,
              grossAmount: r.grossAmount,
              netPayment: r.netPayment,
              bankName: r.bankName,
              routingNumber: r.routingNumber,
              accountNumber: r.accountNumber,
              source: result.documentType as any,
              status: 'pending' as const
            }));
            await persistRecipients(dealId, recipientRecords);
          }
          
          // Persist waterfall tiers immediately
          if (result.extractedData.waterfallTiers && result.extractedData.waterfallTiers.length > 0) {
            await persistWaterfallTiers(dealId, result.extractedData.waterfallTiers);
          }
        } catch (err) {
          console.error('Error persisting document data:', err);
        }
      }
    }
  }, [dealId, userId, state.documents, persistDocument, persistRecipients, persistWaterfallTiers]);

  const handleProcessingError = useCallback((docId: string, error: string) => {
    setState(prev => ({
      ...prev,
      documents: prev.documents.map(d =>
        d.id === docId ? { ...d, status: 'error', error } : d
      )
    }));
  }, []);

  const handleAllProcessingComplete = useCallback(async () => {
    // Merge all extracted recipients
    const allRecipients: Recipient[] = [];
    const recipientMap = new Map<string, Recipient>();

    state.extractions.forEach(extraction => {
      extraction.extractedData.recipients?.forEach(r => {
        const normalizedName = r.name.toLowerCase().trim();
        const existing = recipientMap.get(normalizedName);
        
        if (existing) {
          // Merge data
          recipientMap.set(normalizedName, {
            ...existing,
            ...r,
            id: existing.id,
            source: 'merged' as const,
            status: 'verified'
          });
        } else {
          recipientMap.set(normalizedName, {
            ...r,
            id: crypto.randomUUID(),
            source: extraction.documentType as any,
            status: 'pending'
          });
        }
      });
    });

    const recipients = Array.from(recipientMap.values());

    // Call discrepancy detection
    try {
      const { data, error } = await supabase.functions.invoke('detect-discrepancies', {
        body: {
          dealId,
          extractions: state.extractions.map(e => ({
            documentType: e.documentType,
            extractedData: e.extractedData
          }))
        }
      });

      const discrepancies: Discrepancy[] = (data?.discrepancies || []).map((d: any) => ({
        id: crypto.randomUUID(),
        ...d,
        status: 'pending'
      }));

      setState(prev => ({
        ...prev,
        recipients,
        discrepancies,
        currentStep: 'review'
      }));
    } catch (err) {
      toast({
        title: "Warning",
        description: "Could not run discrepancy detection. Proceeding with review.",
        variant: "destructive"
      });
      
      setState(prev => ({
        ...prev,
        recipients,
        currentStep: 'review'
      }));
    }
  }, [dealId, state.extractions]);

  // Step 4: Review handlers
  const resolveDiscrepancy = useCallback((id: string, resolution: string, resolvedValue: string) => {
    setState(prev => ({
      ...prev,
      discrepancies: prev.discrepancies.map(d =>
        d.id === id ? { ...d, status: 'resolved', resolution } : d
      )
    }));
    
    toast({
      title: "Discrepancy resolved",
      description: "The issue has been marked as resolved."
    });
  }, []);

  const ignoreDiscrepancy = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      discrepancies: prev.discrepancies.map(d =>
        d.id === id ? { ...d, status: 'ignored' } : d
      )
    }));
  }, []);

  const updateRecipient = useCallback((id: string, updates: Partial<Recipient>) => {
    setState(prev => ({
      ...prev,
      recipients: prev.recipients.map(r =>
        r.id === id ? { ...r, ...updates } : r
      )
    }));
  }, []);

  const mergeRecipients = useCallback((keepId: string, mergeIds: string[]) => {
    setState(prev => {
      const keepRecipient = prev.recipients.find(r => r.id === keepId);
      const mergeRecipients = prev.recipients.filter(r => mergeIds.includes(r.id));
      
      if (!keepRecipient) return prev;
      
      // Merge data from all duplicates into the kept recipient
      const mergedData: Partial<Recipient> = {
        source: 'merged' as const,
        status: 'verified'
      };
      
      // Combine all available data, preferring non-null values
      mergeRecipients.forEach(mr => {
        if (mr.email && !keepRecipient.email) mergedData.email = mr.email;
        if (mr.shares && !keepRecipient.shares) mergedData.shares = mr.shares;
        if (mr.ownershipPercentage && !keepRecipient.ownershipPercentage) mergedData.ownershipPercentage = mr.ownershipPercentage;
        if (mr.grossAmount && !keepRecipient.grossAmount) mergedData.grossAmount = mr.grossAmount;
        if (mr.netPayment && !keepRecipient.netPayment) mergedData.netPayment = mr.netPayment;
        if (mr.bankName && !keepRecipient.bankName) mergedData.bankName = mr.bankName;
        if (mr.routingNumber && !keepRecipient.routingNumber) mergedData.routingNumber = mr.routingNumber;
        if (mr.accountNumber && !keepRecipient.accountNumber) mergedData.accountNumber = mr.accountNumber;
      });
      
      return {
        ...prev,
        recipients: prev.recipients
          .filter(r => !mergeIds.includes(r.id))
          .map(r => r.id === keepId ? { ...r, ...mergedData } : r)
      };
    });
  }, []);

  const removeRecipient = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      recipients: prev.recipients.filter(r => r.id !== id)
    }));
  }, []);

  // Step 5: Approval handlers
  const handleApprove = useCallback(async () => {
    try {
      // Persist all deal data to database
      await persistDealData(
        dealId,
        state.dealSetup,
        state.documents,
        state.recipients,
        state.discrepancies,
        waterfallTiers
      );

      toast({
        title: "Deal Approved",
        description: `${state.dealSetup.dealName} has been finalized and is ready for disbursement.`
      });
      navigate(`/ontology/${dealId}`);
    } catch (err) {
      console.error('Error approving deal:', err);
      toast({
        title: "Error",
        description: "Failed to save deal. Please try again.",
        variant: "destructive"
      });
    }
  }, [navigate, dealId, state, waterfallTiers, persistDealData]);

  const handleSaveDraft = useCallback(async () => {
    try {
      // Persist current state as draft
      await persistDealData(
        dealId,
        state.dealSetup,
        state.documents,
        state.recipients,
        state.discrepancies,
        waterfallTiers
      );
      
      toast({
        title: "Draft Saved",
        description: "Your deal has been saved as a draft."
      });
    } catch (err) {
      console.error('Error saving draft:', err);
      toast({
        title: "Error",
        description: "Failed to save draft.",
        variant: "destructive"
      });
    }
  }, [dealId, state, waterfallTiers, persistDealData]);

  // Get current step index
  const currentStepIndex = STEPS.findIndex(s => s.key === state.currentStep);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigate("/deals")}
                className="text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Deals
              </Button>
              <div className="h-6 w-px bg-border" />
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
                  <Building2 className="h-4 w-4 text-primary-foreground" />
                </div>
                <span className="font-semibold text-foreground tracking-tight">PIVT</span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="h-4 w-4" />
              <span>256-bit encrypted</span>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Stepper */}
      <div className="border-b border-border/50 bg-card/50">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-4">
          <div className="flex items-center justify-center gap-2">
            {STEPS.map((step, index) => {
              const isCompleted = index < currentStepIndex;
              const isCurrent = step.key === state.currentStep;
              
              return (
                <div key={step.key} className="flex items-center">
                  {index > 0 && (
                    <div className={cn(
                      "w-12 h-0.5 mx-2",
                      isCompleted ? "bg-primary" : "bg-border"
                    )} />
                  )}
                  
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "h-8 w-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors",
                      isCompleted && "bg-primary text-primary-foreground",
                      isCurrent && "bg-primary/10 text-primary border-2 border-primary",
                      !isCompleted && !isCurrent && "bg-muted text-muted-foreground"
                    )}>
                      {isCompleted ? <Check className="h-4 w-4" /> : step.number}
                    </div>
                    <span className={cn(
                      "text-sm font-medium hidden sm:block",
                      isCurrent ? "text-foreground" : "text-muted-foreground"
                    )}>
                      {step.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 lg:px-8 py-12">
        <AnimatePresence mode="wait">
          {state.currentStep === 'setup' && (
            <DealSetupStep
              key="setup"
              data={state.dealSetup}
              onUpdate={updateDealSetup}
              onNext={() => goToStep('upload')}
            />
          )}
          
          {state.currentStep === 'upload' && (
            <DocumentUploadStep
              key="upload"
              dealSetup={state.dealSetup}
              documents={state.documents}
              onAddDocuments={addDocuments}
              onRemoveDocument={removeDocument}
              onUpdateDocumentType={updateDocumentType}
              onNext={() => goToStep('processing')}
              onBack={() => goToStep('setup')}
            />
          )}
          
          {state.currentStep === 'processing' && (
            <ProcessingStep
              key="processing"
              documents={state.documents}
              dealId={dealId}
              onDocumentProcessed={handleDocumentProcessed}
              onAllComplete={handleAllProcessingComplete}
              onError={handleProcessingError}
            />
          )}
          
          {state.currentStep === 'review' && (
            <ReviewStep
              key="review"
              dealSetup={state.dealSetup}
              recipients={state.recipients}
              discrepancies={state.discrepancies}
              extractions={state.extractions}
              onResolveDiscrepancy={resolveDiscrepancy}
              onIgnoreDiscrepancy={ignoreDiscrepancy}
              onUpdateRecipient={updateRecipient}
              onMergeRecipients={mergeRecipients}
              onRemoveRecipient={removeRecipient}
              onNext={() => goToStep('approval')}
              onBack={() => goToStep('upload')}
              dealId={dealId}
            />
          )}
          
          {state.currentStep === 'approval' && (
            <ApprovalStep
              key="approval"
              dealSetup={state.dealSetup}
              recipients={state.recipients}
              discrepancies={state.discrepancies}
              documentsCount={state.documents.length}
              onApprove={handleApprove}
              onSaveDraft={handleSaveDraft}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

// Helper function to classify document type based on filename
function classifyDocument(filename: string): DocumentType {
  const lower = filename.toLowerCase();
  
  // LOI / Term Sheet detection (check first as they're often used early in PE deals)
  if (lower.includes('loi') || lower.includes('letter of intent') || lower.includes('letter-of-intent')) {
    return 'loi';
  }
  if (lower.includes('term sheet') || lower.includes('termsheet') || lower.includes('term-sheet') || lower.includes('terms')) {
    return 'term_sheet';
  }
  if (lower.includes('spa') || lower.includes('agreement') || lower.includes('stock purchase') || lower.includes('merger') || lower.includes('asset purchase')) {
    return 'spa';
  }
  if (lower.includes('payout') || lower.includes('schedule') || lower.includes('distribution') || lower.includes('waterfall') || lower.includes('funds flow')) {
    return 'payout_schedule';
  }
  if (lower.includes('wire') || lower.includes('bank') || lower.includes('instruction') || lower.includes('routing')) {
    return 'wire_instructions';
  }
  if (lower.includes('cap') || lower.includes('capitalization') || lower.includes('shareholder')) {
    return 'cap_table';
  }
  // New document types
  if (lower.includes('closing') || lower.includes('settlement') || lower.includes('final')) {
    return 'closing_statement';
  }
  if (lower.includes('tax') || lower.includes('w-9') || lower.includes('w9') || lower.includes('withholding')) {
    return 'tax_schedule';
  }
  if (lower.includes('escrow')) {
    return 'escrow_agreement';
  }
  if (lower.includes('indemnif') || lower.includes('survival')) {
    return 'indemnification';
  }
  if (lower.includes('side letter') || lower.includes('carve') || lower.includes('management')) {
    return 'side_letter';
  }
  
  return 'other';
}
