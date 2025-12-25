/**
 * DemoShell Component
 * Persistent wrapper for the live demo experience
 */

import React from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  ChevronLeft, 
  ChevronRight, 
  RotateCcw, 
  X, 
  Clock,
  CheckCircle2
} from 'lucide-react';
import { useDemoStore, formatElapsedTime } from '@/lib/demo/demoStore';
import { cn } from '@/lib/utils';

interface DemoShellProps {
  children: React.ReactNode;
  stepTitle: string;
  stepDescription: string;
  canProceed?: boolean;
  onNext?: () => void;
  onBack?: () => void;
}

const STEP_TITLES = [
  'Document Ingestion',
  'Discrepancy Detection',
  'Resolution Workflow',
  'Verification Dashboard',
  'Ready to Execute',
];

export function DemoShell({
  children,
  stepTitle,
  stepDescription,
  canProceed = true,
  onNext,
  onBack,
}: DemoShellProps) {
  const {
    currentStep,
    totalSteps,
    elapsedTimeSeconds,
    nextStep,
    prevStep,
    resetDemo,
    getResolvedCount,
    getUnresolvedCount,
    actionsCompleted,
  } = useDemoStore();

  const progress = (currentStep / totalSteps) * 100;
  const resolvedCount = getResolvedCount();
  const unresolvedCount = getUnresolvedCount();

  const handleNext = () => {
    if (onNext) {
      onNext();
    }
    nextStep();
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    }
    prevStep();
  };

  const handleReset = () => {
    if (window.confirm('Reset the demo? All progress will be lost.')) {
      resetDemo();
      window.location.href = '/demo/live';
    }
  };

  const handleExit = () => {
    if (window.confirm('Exit the demo?')) {
      window.location.href = '/';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Top Navigation Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-slate-900/95 backdrop-blur-sm border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo and Title */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">P</span>
                </div>
                <span className="text-white font-semibold text-lg">PIVT</span>
              </div>
              <Badge variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                Live Demo
              </Badge>
            </div>

            {/* Progress Indicator */}
            <div className="hidden md:flex items-center space-x-6">
              {STEP_TITLES.map((title, index) => (
                <div
                  key={index}
                  className={cn(
                    'flex items-center space-x-2 text-sm',
                    index + 1 === currentStep
                      ? 'text-white'
                      : index + 1 < currentStep
                      ? 'text-green-400'
                      : 'text-slate-500'
                  )}
                >
                  <div
                    className={cn(
                      'w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium',
                      index + 1 === currentStep
                        ? 'bg-blue-500 text-white'
                        : index + 1 < currentStep
                        ? 'bg-green-500 text-white'
                        : 'bg-slate-700 text-slate-400'
                    )}
                  >
                    {index + 1 < currentStep ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      index + 1
                    )}
                  </div>
                  <span className="hidden lg:inline">{title}</span>
                </div>
              ))}
            </div>

            {/* Timer and Actions */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-slate-300">
                <Clock className="w-4 h-4" />
                <span className="font-mono text-sm">
                  {formatElapsedTime(elapsedTimeSeconds)}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="text-slate-400 hover:text-white"
              >
                <RotateCcw className="w-4 h-4 mr-1" />
                Reset
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleExit}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-20 pb-24 min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Step Header */}
          <div className="mb-8 pt-4">
            <div className="flex items-center space-x-2 text-slate-400 text-sm mb-2">
              <span>Step {currentStep} of {totalSteps}</span>
              {unresolvedCount > 0 && (
                <>
                  <span>•</span>
                  <span className="text-yellow-400">
                    {unresolvedCount} discrepancies pending
                  </span>
                </>
              )}
              {resolvedCount > 0 && (
                <>
                  <span>•</span>
                  <span className="text-green-400">
                    {resolvedCount} resolved
                  </span>
                </>
              )}
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">{stepTitle}</h1>
            <p className="text-slate-400 text-lg max-w-3xl">{stepDescription}</p>
          </div>

          {/* Step Content */}
          <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6 min-h-[500px]">
            {children}
          </div>
        </div>
      </main>

      {/* Bottom Navigation */}
      <footer className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-sm border-t border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Back Button */}
            <Button
              variant="ghost"
              onClick={handleBack}
              disabled={currentStep === 1}
              className="text-slate-300 hover:text-white disabled:opacity-50"
            >
              <ChevronLeft className="w-5 h-5 mr-1" />
              Back
            </Button>

            {/* Step Info */}
            <div className="flex items-center space-x-4">
              <span className="text-slate-400 text-sm">
                {actionsCompleted} actions completed
              </span>
            </div>

            {/* Next Button */}
            <Button
              onClick={handleNext}
              disabled={!canProceed || currentStep === totalSteps}
              className={cn(
                'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600',
                'text-white font-medium px-6'
              )}
            >
              {currentStep === totalSteps ? 'Complete' : 'Continue'}
              <ChevronRight className="w-5 h-5 ml-1" />
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default DemoShell;
