import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, CheckCircle2, AlertCircle, Sparkles, Check, Brain, FileSearch, Calculator, Users, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { UploadedDocument, ExtractionResult } from "./types";
import { supabase } from "@/integrations/supabase/client";
import { Progress } from "@/components/ui/progress";

interface ProcessingStepProps {
  documents: UploadedDocument[];
  dealId: string;
  onDocumentProcessed: (docId: string, result: ExtractionResult) => void;
  onAllComplete: () => void;
  onError: (docId: string, error: string) => void;
}

interface LogEntry {
  id: string;
  timestamp: Date;
  message: string;
  type: 'info' | 'success' | 'warning';
}

interface ThinkingStep {
  id: string;
  icon: React.ElementType;
  label: string;
  description: string;
  status: 'pending' | 'active' | 'complete';
}

const THINKING_STEPS: Omit<ThinkingStep, 'status'>[] = [
  { id: 'analyze', icon: FileSearch, label: 'Analyzing', description: 'Reading document structure and format...' },
  { id: 'extract', icon: Brain, label: 'Extracting', description: 'Identifying key financial data points...' },
  { id: 'validate', icon: Calculator, label: 'Validating', description: 'Cross-referencing extracted values...' },
  { id: 'classify', icon: Users, label: 'Classifying', description: 'Categorizing recipients and entities...' },
  { id: 'finalize', icon: Package, label: 'Finalizing', description: 'Preparing structured output...' },
];

export const ProcessingStep = ({ 
  documents, 
  dealId,
  onDocumentProcessed, 
  onAllComplete,
  onError 
}: ProcessingStepProps) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [processedCount, setProcessedCount] = useState(0);
  const [startTime] = useState(Date.now());
  const [elapsedTime, setElapsedTime] = useState(0);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const processingRef = useRef(false);
  
  // Enhanced progress tracking
  const [documentProgress, setDocumentProgress] = useState<Record<string, number>>({});
  const [documentThinkingSteps, setDocumentThinkingSteps] = useState<Record<string, ThinkingStep[]>>({});
  const progressIntervalRef = useRef<Record<string, NodeJS.Timeout>>({});

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: crypto.randomUUID(),
      timestamp: new Date(),
      message,
      type
    }]);
  };

  // Initialize thinking steps for a document
  const initializeThinkingSteps = (docId: string) => {
    setDocumentThinkingSteps(prev => ({
      ...prev,
      [docId]: THINKING_STEPS.map(step => ({ ...step, status: 'pending' as const }))
    }));
  };

  // Update thinking step status
  const updateThinkingStep = (docId: string, stepIndex: number, status: ThinkingStep['status']) => {
    setDocumentThinkingSteps(prev => {
      const steps = [...(prev[docId] || [])];
      if (steps[stepIndex]) {
        steps[stepIndex] = { ...steps[stepIndex], status };
      }
      return { ...prev, [docId]: steps };
    });
  };

  // Start simulated progress for a document
  const startProgressSimulation = (docId: string) => {
    setDocumentProgress(prev => ({ ...prev, [docId]: 5 }));
    initializeThinkingSteps(docId);
    
    let currentProgress = 5;
    let currentStep = 0;
    
    // Mark first step as active
    setTimeout(() => updateThinkingStep(docId, 0, 'active'), 100);
    
    progressIntervalRef.current[docId] = setInterval(() => {
      // Simulate progress based on phases
      const increment = Math.random() * 3 + 1; // 1-4% increment
      currentProgress = Math.min(currentProgress + increment, 85); // Cap at 85% until complete
      
      setDocumentProgress(prev => ({ ...prev, [docId]: Math.round(currentProgress) }));
      
      // Update thinking steps based on progress
      const newStep = Math.floor(currentProgress / 20); // 0-20, 20-40, 40-60, 60-80, 80+
      if (newStep > currentStep && newStep < THINKING_STEPS.length) {
        // Complete previous step
        updateThinkingStep(docId, currentStep, 'complete');
        // Activate new step
        updateThinkingStep(docId, newStep, 'active');
        currentStep = newStep;
      }
    }, 300);
  };

  // Complete progress for a document
  const completeProgress = (docId: string) => {
    if (progressIntervalRef.current[docId]) {
      clearInterval(progressIntervalRef.current[docId]);
      delete progressIntervalRef.current[docId];
    }
    
    setDocumentProgress(prev => ({ ...prev, [docId]: 100 }));
    
    // Mark all steps as complete
    setDocumentThinkingSteps(prev => {
      const steps = (prev[docId] || []).map(step => ({ ...step, status: 'complete' as const }));
      return { ...prev, [docId]: steps };
    });
  };

  // Auto scroll to latest log
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Update elapsed time
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      Object.values(progressIntervalRef.current).forEach(interval => clearInterval(interval));
    };
  }, []);

  // Process documents sequentially
  useEffect(() => {
    if (processingRef.current) return;
    processingRef.current = true;

    const processDocuments = async () => {
      addLog("Starting document processing pipeline...");
      
      for (const doc of documents) {
        if (doc.status === 'completed') {
          setDocumentProgress(prev => ({ ...prev, [doc.id]: 100 }));
          setProcessedCount(prev => prev + 1);
          continue;
        }

        addLog(`Processing ${doc.file.name}...`);
        startProgressSimulation(doc.id);
        
        try {
          // Read file as base64
          const base64 = await readFileAsBase64(doc.file);
          
          // Call the extraction API
          const { data, error } = await supabase.functions.invoke('process-deal-documents', {
            body: {
              documentContent: base64,
              documentType: doc.documentType,
              fileName: doc.file.name,
              dealId,
              fileType: doc.file.type,
              isBase64: true
            }
          });

          if (error) throw error;
          if (data.error) throw new Error(data.error);

          const result: ExtractionResult = {
            documentType: data.documentType,
            confidence: data.confidence,
            fieldsExtracted: data.fieldsExtracted,
            extractedData: data.extractedData || {}
          };

          // Complete progress
          completeProgress(doc.id);

          // Log extraction results
          const recipientCount = result.extractedData.recipients?.length || 0;
          if (recipientCount > 0) {
            addLog(`Found ${recipientCount} recipients`, 'success');
            result.extractedData.recipients?.slice(0, 3).forEach(r => {
              const amount = r.netPayment || r.grossAmount;
              addLog(`• ${r.name}${amount ? ` ($${amount.toLocaleString()})` : ''}`, 'info');
            });
            if (recipientCount > 3) {
              addLog(`• ... and ${recipientCount - 3} more recipients`, 'info');
            }
          }

          if (result.extractedData.dealMetadata?.escrowPercentage) {
            addLog(`Detected escrow holdback: ${result.extractedData.dealMetadata.escrowPercentage}%`, 'success');
          }

          onDocumentProcessed(doc.id, result);
          setProcessedCount(prev => prev + 1);
          addLog(`✓ Completed ${doc.file.name} (${result.confidence}% confidence)`, 'success');

        } catch (err) {
          completeProgress(doc.id);
          const message = err instanceof Error ? err.message : 'Unknown error';
          addLog(`✗ Error processing ${doc.file.name}: ${message}`, 'warning');
          onError(doc.id, message);
        }
      }

      addLog("All documents processed. Analyzing discrepancies...", 'info');
      
      // Small delay before completing
      setTimeout(() => {
        onAllComplete();
      }, 1500);
    };

    processDocuments();
  }, []);

  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Remove the data URL prefix
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto"
    >
      {/* Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-primary/10 mb-6">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          >
            <Sparkles className="h-10 w-10 text-primary" />
          </motion.div>
        </div>
        <h2 className="text-2xl font-light text-foreground mb-2">
          Processing Your Documents
        </h2>
        <p className="text-muted-foreground">
          Our AI is extracting structured data from your deal documents
        </p>
      </div>

      {/* Progress Cards */}
      <div className="space-y-4 mb-8">
        {documents.map((doc, index) => {
          const progress = documentProgress[doc.id] || 0;
          const isProcessed = progress === 100;
          const isCurrent = progress > 0 && progress < 100;
          const thinkingSteps = documentThinkingSteps[doc.id] || [];
          
          return (
            <motion.div
              key={doc.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                "bg-card border rounded-xl p-5 transition-colors",
                isProcessed ? "border-success/30" : isCurrent ? "border-primary/50" : "border-border/50"
              )}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  {isProcessed ? (
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  ) : isCurrent ? (
                    <Loader2 className="h-5 w-5 text-primary animate-spin" />
                  ) : (
                    <div className="h-5 w-5 rounded-full border-2 border-muted-foreground/30" />
                  )}
                  <span className="font-medium text-foreground">{doc.file.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-mono text-muted-foreground">
                    {progress}%
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {isProcessed ? 'Completed' : isCurrent ? 'Extracting...' : 'Queued'}
                  </span>
                </div>
              </div>
              
              {/* Progress Bar */}
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className={cn(
                    "h-full rounded-full",
                    isProcessed ? "bg-success" : "bg-primary"
                  )}
                />
              </div>
              
              {/* Chain of Thought Thinking Steps */}
              {(isCurrent || isProcessed) && thinkingSteps.length > 0 && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-4 pl-2 space-y-2"
                >
                  {thinkingSteps.map((step, stepIndex) => {
                    const Icon = step.icon;
                    return (
                      <motion.div
                        key={step.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: stepIndex * 0.1 }}
                        className="flex items-center gap-3 text-sm"
                      >
                        <div className={cn(
                          "flex items-center justify-center w-6 h-6 rounded-full",
                          step.status === 'complete' && "bg-success/10",
                          step.status === 'active' && "bg-primary/10",
                          step.status === 'pending' && "bg-muted"
                        )}>
                          {step.status === 'complete' ? (
                            <Check className="h-3.5 w-3.5 text-success" />
                          ) : step.status === 'active' ? (
                            <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />
                          ) : (
                            <Icon className="h-3.5 w-3.5 text-muted-foreground/50" />
                          )}
                        </div>
                        <span className={cn(
                          "transition-colors",
                          step.status === 'complete' && "text-muted-foreground",
                          step.status === 'active' && "text-foreground font-medium",
                          step.status === 'pending' && "text-muted-foreground/50"
                        )}>
                          {step.description}
                        </span>
                      </motion.div>
                    );
                  })}
                </motion.div>
              )}
              
              {doc.extractionResult && (
                <p className="text-sm text-muted-foreground mt-3 pl-2">
                  ✓ Extracted {doc.extractionResult.fieldsExtracted} fields, {doc.extractionResult.extractedData.recipients?.length || 0} recipients
                </p>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Live Extraction Feed */}
      <div className="bg-card border border-border/50 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between bg-muted/30">
          <h3 className="text-sm font-medium text-foreground">Live Extraction Feed</h3>
          <span className="text-sm text-muted-foreground font-mono">
            Elapsed: {formatTime(elapsedTime)}
          </span>
        </div>
        
        <div className="h-[200px] overflow-y-auto p-4 font-mono text-sm bg-muted/10">
          <AnimatePresence>
            {logs.map((log) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={cn(
                  "py-1",
                  log.type === 'success' && "text-success",
                  log.type === 'warning' && "text-warning",
                  log.type === 'info' && "text-muted-foreground"
                )}
              >
                <span className="text-muted-foreground/50 mr-2">
                  {log.timestamp.toLocaleTimeString()}
                </span>
                {log.message}
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={logsEndRef} />
        </div>
      </div>
    </motion.div>
  );
};