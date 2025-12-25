import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, ChevronLeft, ChevronRight, X, MapPin } from 'lucide-react';
import { useDemo } from '@/contexts/DemoContext';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

export function DemoTourButton() {
  const { isDemoMode, startTour, isTourActive } = useDemo();

  if (!isDemoMode || isTourActive) return null;

  return (
    <Button
      onClick={startTour}
      variant="outline"
      size="sm"
      className="gap-2 border-amber-500/50 text-amber-600 hover:bg-amber-500/10"
    >
      <Play className="h-3 w-3" />
      Start Demo Tour
    </Button>
  );
}

export function DemoTourOverlay() {
  const navigate = useNavigate();
  const {
    isTourActive,
    currentTourStep,
    demoTourSteps,
    nextTourStep,
    prevTourStep,
    endTour,
  } = useDemo();

  const currentStep = demoTourSteps[currentTourStep];
  const progress = ((currentTourStep + 1) / demoTourSteps.length) * 100;

  // Navigate to step path when step changes
  useEffect(() => {
    if (isTourActive && currentStep?.path) {
      navigate(currentStep.path);
    }
  }, [isTourActive, currentStep, navigate]);

  return (
    <AnimatePresence>
      {isTourActive && currentStep && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/60 backdrop-blur-sm z-50"
            onClick={endTour}
          />

          {/* Tour Card */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg"
          >
            <div className="bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
              {/* Progress */}
              <div className="px-4 pt-4">
                <Progress value={progress} className="h-1" />
              </div>

              {/* Header */}
              <div className="px-4 pt-3 pb-2 flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                    <MapPin className="h-4 w-4 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Step {currentTourStep + 1} of {demoTourSteps.length}
                    </p>
                    <h3 className="font-semibold text-foreground">
                      {currentStep.title}
                    </h3>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={endTour}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Description */}
              <div className="px-4 pb-4">
                <p className="text-sm text-muted-foreground">
                  {currentStep.description}
                </p>
              </div>

              {/* Actions */}
              <div className="px-4 pb-4 flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={prevTourStep}
                  disabled={currentTourStep === 0}
                  className="gap-1"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={endTour}>
                    Skip Tour
                  </Button>
                  <Button
                    size="sm"
                    onClick={nextTourStep}
                    className="gap-1 bg-amber-500 hover:bg-amber-600 text-white"
                  >
                    {currentTourStep === demoTourSteps.length - 1 ? 'Finish' : 'Next'}
                    {currentTourStep < demoTourSteps.length - 1 && <ChevronRight className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
