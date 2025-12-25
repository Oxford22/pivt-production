import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FileText, CheckCircle2, AlertTriangle, Loader2, 
  Shield, Clock, DollarSign, Zap, ArrowRight 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface DemoAnimationProps {
  onComplete: (mockData: { discrepancies: any[]; summary: any }) => void;
  onSkip: () => void;
}

const DEMO_STEPS = [
  { id: 'scan_spa', text: 'Scanning Stock Purchase Agreement...', duration: 1500 },
  { id: 'extract_deal', text: 'Extracting deal terms: $245M purchase price', duration: 1200 },
  { id: 'scan_payout', text: 'Analyzing Payout Schedule...', duration: 1400 },
  { id: 'extract_recipients', text: 'Extracting 47 recipients and payment amounts', duration: 1600 },
  { id: 'scan_wire', text: 'Processing Wire Instructions...', duration: 1300 },
  { id: 'extract_bank', text: 'Validating 47 bank accounts', duration: 1200 },
  { id: 'cross_ref', text: 'Cross-referencing all documents...', duration: 2000 },
  { id: 'verify_amounts', text: 'Verifying payment amounts match...', duration: 1500 },
  { id: 'check_names', text: 'Checking recipient name consistency...', duration: 1200 },
  { id: 'validate_routing', text: 'Validating ABA routing numbers...', duration: 1000 },
];

const MOCK_DISCREPANCIES = [
  {
    type: 'payment_amount_mismatch',
    severity: 'critical' as const,
    field: 'net_payment',
    description: 'Payment amount mismatch for Rachel Martinez',
    sourceALabel: 'Payout Schedule',
    sourceAValue: '$14,077,500',
    sourceBLabel: 'Wire Instructions',
    sourceBValue: '$14,850,000',
    variance: 772500,
    varianceDescription: '$772,500 overpayment risk',
    recipientName: 'Rachel Martinez',
    status: 'pending' as const,
  },
  {
    type: 'name_mismatch',
    severity: 'warning' as const,
    field: 'recipient_name',
    description: 'Recipient name inconsistency detected',
    sourceALabel: 'Payout Schedule',
    sourceAValue: 'Sequoia Capital Fund XIV',
    sourceBLabel: 'Wire Instructions',
    sourceBValue: 'Sequoia Capital Fund XIV, L.P.',
    variance: 0,
    varianceDescription: 'Legal entity suffix mismatch',
    recipientName: 'Sequoia Capital',
    status: 'pending' as const,
  },
  {
    type: 'invalid_bank_details',
    severity: 'critical' as const,
    field: 'routing_number',
    description: 'Invalid routing number for David Kim',
    sourceALabel: 'Wire Instructions',
    sourceAValue: '021000021',
    sourceBLabel: 'ABA Checksum',
    sourceBValue: 'INVALID',
    variance: 147000,
    varianceDescription: '$147,000 payment at risk',
    recipientName: 'David Kim',
    status: 'pending' as const,
  },
];

export function DemoAnimation({ onComplete, onSkip }: DemoAnimationProps) {
  const [phase, setPhase] = useState<'progress' | 'discrepancy' | 'summary'>('progress');
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [showDiscrepancy, setShowDiscrepancy] = useState(false);
  const [currentDiscrepancyIndex, setCurrentDiscrepancyIndex] = useState(0);
  const [startTime] = useState(Date.now());
  const [elapsedTime, setElapsedTime] = useState(0);

  // Progress phase
  useEffect(() => {
    if (phase !== 'progress') return;

    const stepInterval = setInterval(() => {
      setCurrentStep(prev => {
        if (prev >= DEMO_STEPS.length - 1) {
          clearInterval(stepInterval);
          setTimeout(() => setPhase('discrepancy'), 500);
          return prev;
        }
        return prev + 1;
      });
    }, DEMO_STEPS[currentStep]?.duration || 1500);

    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + 2, 100));
      setElapsedTime(Date.now() - startTime);
    }, 100);

    return () => {
      clearInterval(stepInterval);
      clearInterval(progressInterval);
    };
  }, [phase, currentStep, startTime]);

  // Discrepancy reveal phase
  useEffect(() => {
    if (phase !== 'discrepancy') return;
    
    setShowDiscrepancy(true);
    
    const timer = setTimeout(() => {
      if (currentDiscrepancyIndex < MOCK_DISCREPANCIES.length - 1) {
        setShowDiscrepancy(false);
        setTimeout(() => {
          setCurrentDiscrepancyIndex(prev => prev + 1);
          setShowDiscrepancy(true);
        }, 300);
      } else {
        setTimeout(() => setPhase('summary'), 2000);
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [phase, currentDiscrepancyIndex]);

  const currentDisc = MOCK_DISCREPANCIES[currentDiscrepancyIndex];
  const totalExposure = MOCK_DISCREPANCIES.reduce((sum, d) => sum + (d.variance || 0), 0);
  const finalTime = Math.round(elapsedTime / 1000);

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center">
      <AnimatePresence mode="wait">
        {/* Progress Phase */}
        {phase === 'progress' && (
          <motion.div
            key="progress"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="w-full max-w-2xl mx-auto p-8 space-y-8"
          >
            <div className="text-center space-y-4">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center"
              >
                <Shield className="h-8 w-8 text-primary" />
              </motion.div>
              <h2 className="text-2xl font-bold">PIVT Document Verification</h2>
              <p className="text-muted-foreground">AI-powered cross-document analysis in progress</p>
            </div>

            <div className="space-y-4">
              <Progress value={progress} className="h-3" />
              
              <div className="min-h-[60px] flex items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStep}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="flex items-center gap-3 text-lg"
                  >
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    <span>{DEMO_STEPS[currentStep]?.text}</span>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex justify-center gap-8 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span>3 documents</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>{Math.round(elapsedTime / 1000)}s elapsed</span>
                </div>
              </div>
            </div>

            <div className="flex justify-center">
              <Button variant="ghost" size="sm" onClick={onSkip}>
                Skip Demo
              </Button>
            </div>
          </motion.div>
        )}

        {/* Discrepancy Reveal Phase */}
        {phase === 'discrepancy' && (
          <motion.div
            key="discrepancy"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-4xl mx-auto p-8"
          >
            {/* Pulsing red overlay for critical issues */}
            <AnimatePresence>
              {showDiscrepancy && currentDisc.severity === 'critical' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.15, 0] }}
                  transition={{ duration: 0.5, repeat: 2 }}
                  className="fixed inset-0 bg-destructive pointer-events-none"
                />
              )}
            </AnimatePresence>

            <div className="text-center mb-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200 }}
                className={cn(
                  "mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-4",
                  currentDisc.severity === 'critical' ? "bg-destructive/20" : "bg-yellow-500/20"
                )}
              >
                <AlertTriangle className={cn(
                  "h-10 w-10",
                  currentDisc.severity === 'critical' ? "text-destructive" : "text-yellow-500"
                )} />
              </motion.div>
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-2xl font-bold"
              >
                {currentDisc.severity === 'critical' ? '🚨 Critical Discrepancy Found' : '⚠️ Warning Detected'}
              </motion.h2>
              <p className="text-muted-foreground mt-2">
                Issue {currentDiscrepancyIndex + 1} of {MOCK_DISCREPANCIES.length}
              </p>
            </div>

            <AnimatePresence mode="wait">
              {showDiscrepancy && (
                <motion.div
                  key={currentDiscrepancyIndex}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -40 }}
                  className="space-y-6"
                >
                  <div className={cn(
                    "p-6 rounded-xl border-2",
                    currentDisc.severity === 'critical' 
                      ? "border-destructive bg-destructive/5" 
                      : "border-yellow-500 bg-yellow-500/5"
                  )}>
                    <h3 className="text-lg font-semibold mb-2">{currentDisc.description}</h3>
                    
                    {/* Side by side comparison with highlighting */}
                    <div className="grid grid-cols-2 gap-6 mt-6">
                      <motion.div
                        initial={{ x: -50, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="p-4 rounded-lg bg-background border-2 border-primary/50"
                      >
                        <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wide">
                          {currentDisc.sourceALabel}
                        </p>
                        <p className="text-2xl font-mono font-bold text-primary">
                          {currentDisc.sourceAValue}
                        </p>
                      </motion.div>

                      <motion.div
                        initial={{ x: 50, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        className={cn(
                          "p-4 rounded-lg bg-background border-2",
                          currentDisc.severity === 'critical' 
                            ? "border-destructive" 
                            : "border-yellow-500"
                        )}
                      >
                        <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wide">
                          {currentDisc.sourceBLabel}
                        </p>
                        <p className={cn(
                          "text-2xl font-mono font-bold",
                          currentDisc.severity === 'critical' 
                            ? "text-destructive" 
                            : "text-yellow-600"
                        )}>
                          {currentDisc.sourceBValue}
                        </p>
                      </motion.div>
                    </div>

                    {currentDisc.variance > 0 && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.7 }}
                        className="mt-4 p-3 rounded-lg bg-destructive/10 text-center"
                      >
                        <p className="text-sm text-muted-foreground">Financial Exposure</p>
                        <p className="text-3xl font-bold text-destructive">
                          ${currentDisc.variance.toLocaleString()}
                        </p>
                        <p className="text-sm text-destructive/80">{currentDisc.varianceDescription}</p>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Summary Phase */}
        {phase === 'summary' && (
          <motion.div
            key="summary"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-3xl mx-auto p-8 text-center space-y-8"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
              className="mx-auto w-24 h-24 rounded-full bg-green-500/20 flex items-center justify-center"
            >
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            </motion.div>

            <div className="space-y-2">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-3xl font-bold"
              >
                Verification Complete
              </motion.h2>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-xl text-muted-foreground"
              >
                $24.5M verified in {finalTime} seconds
              </motion.p>
            </div>

            {/* Stats Grid */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="grid grid-cols-3 gap-6"
            >
              <div className="p-6 rounded-xl bg-primary/5 border border-primary/20">
                <Clock className="h-8 w-8 text-primary mx-auto mb-3" />
                <p className="text-3xl font-bold text-primary">4.2 hours</p>
                <p className="text-sm text-muted-foreground">Manual time saved</p>
              </div>

              <div className="p-6 rounded-xl bg-destructive/5 border border-destructive/20">
                <AlertTriangle className="h-8 w-8 text-destructive mx-auto mb-3" />
                <p className="text-3xl font-bold text-destructive">{MOCK_DISCREPANCIES.length}</p>
                <p className="text-sm text-muted-foreground">Issues caught</p>
              </div>

              <div className="p-6 rounded-xl bg-yellow-500/5 border border-yellow-500/20">
                <DollarSign className="h-8 w-8 text-yellow-600 mx-auto mb-3" />
                <p className="text-3xl font-bold text-yellow-600">
                  ${(totalExposure / 1000).toFixed(0)}K
                </p>
                <p className="text-sm text-muted-foreground">$ at risk identified</p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="pt-4"
            >
              <Button 
                size="lg" 
                onClick={() => onComplete({
                  discrepancies: MOCK_DISCREPANCIES,
                  summary: {
                    total: MOCK_DISCREPANCIES.length,
                    critical: MOCK_DISCREPANCIES.filter(d => d.severity === 'critical').length,
                    warning: MOCK_DISCREPANCIES.filter(d => d.severity === 'warning').length,
                    info: 0,
                    totalExposure,
                  }
                })}
                className="gap-2"
              >
                <Zap className="h-5 w-5" />
                View Detailed Results
                <ArrowRight className="h-5 w-5" />
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
