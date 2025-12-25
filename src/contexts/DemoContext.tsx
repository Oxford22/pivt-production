import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  DEMO_FUND,
  DEMO_LPS,
  DEMO_BORROWERS,
  DEMO_CAPITAL_CALLS,
  DEMO_DRAWDOWNS,
  DEMO_SCENARIOS,
  DEMO_TOUR_STEPS,
} from '@/data/demoData';
import type {
  DemoFund,
  DemoLP,
  DemoBorrower,
  DemoCapitalCall,
  DemoDrawdown,
  DemoScenario,
  DemoTourStep,
} from '@/data/demoTypes';

interface DemoContextType {
  // State
  isDemoMode: boolean;
  setDemoMode: (enabled: boolean) => void;
  
  // Tour
  isTourActive: boolean;
  currentTourStep: number;
  startTour: () => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  endTour: () => void;
  
  // Data
  demoFund: DemoFund;
  demoLPs: DemoLP[];
  demoBorrowers: DemoBorrower[];
  demoCapitalCalls: DemoCapitalCall[];
  demoDrawdowns: DemoDrawdown[];
  demoScenarios: DemoScenario[];
  demoTourSteps: DemoTourStep[];
  
  // Helpers
  getBorrowerById: (id: string) => DemoBorrower | undefined;
  getLPById: (id: string) => DemoLP | undefined;
}

const DemoContext = createContext<DemoContextType | undefined>(undefined);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [isDemoMode, setIsDemoMode] = useState(() => {
    const stored = localStorage.getItem('pivt-demo-mode');
    return stored === 'true';
  });
  
  const [isTourActive, setIsTourActive] = useState(false);
  const [currentTourStep, setCurrentTourStep] = useState(0);

  // Persist demo mode preference
  useEffect(() => {
    localStorage.setItem('pivt-demo-mode', String(isDemoMode));
  }, [isDemoMode]);

  const setDemoMode = useCallback((enabled: boolean) => {
    setIsDemoMode(enabled);
    if (!enabled) {
      setIsTourActive(false);
      setCurrentTourStep(0);
    }
  }, []);

  const startTour = useCallback(() => {
    setIsTourActive(true);
    setCurrentTourStep(0);
  }, []);

  const nextTourStep = useCallback(() => {
    if (currentTourStep < DEMO_TOUR_STEPS.length - 1) {
      setCurrentTourStep(prev => prev + 1);
    } else {
      setIsTourActive(false);
    }
  }, [currentTourStep]);

  const prevTourStep = useCallback(() => {
    if (currentTourStep > 0) {
      setCurrentTourStep(prev => prev - 1);
    }
  }, [currentTourStep]);

  const endTour = useCallback(() => {
    setIsTourActive(false);
    setCurrentTourStep(0);
  }, []);

  const getBorrowerById = useCallback((id: string) => {
    return DEMO_BORROWERS.find(b => b.id === id);
  }, []);

  const getLPById = useCallback((id: string) => {
    return DEMO_LPS.find(lp => lp.id === id);
  }, []);

  return (
    <DemoContext.Provider
      value={{
        isDemoMode,
        setDemoMode,
        isTourActive,
        currentTourStep,
        startTour,
        nextTourStep,
        prevTourStep,
        endTour,
        demoFund: DEMO_FUND,
        demoLPs: DEMO_LPS,
        demoBorrowers: DEMO_BORROWERS,
        demoCapitalCalls: DEMO_CAPITAL_CALLS,
        demoDrawdowns: DEMO_DRAWDOWNS,
        demoScenarios: DEMO_SCENARIOS,
        demoTourSteps: DEMO_TOUR_STEPS,
        getBorrowerById,
        getLPById,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (context === undefined) {
    throw new Error('useDemo must be used within a DemoProvider');
  }
  return context;
}
