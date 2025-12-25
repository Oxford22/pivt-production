/**
 * Live Demo Page
 * Interactive guided demo experience for prospects
 * Now featuring Project ATLAS - OpenAI/SentinelOps $2.1B acquisition
 */

import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DemoShell,
  DocumentIngestionStep,
  DiscrepancyDetectionStep,
  ResolutionWorkflowStep,
  VerificationDashboardStep,
  ReadyToExecuteStep,
} from '@/components/demo';
import { useDemoStore } from '@/lib/demo/demoStore';
import { getOpenAIDemoData } from '@/lib/demo/sampleData/openaiDeal';

const STEP_CONFIG = [
  {
    title: 'Document Ingestion',
    description: 'Upload your deal documents and watch AI extract structured data in real-time.',
    component: DocumentIngestionStep,
  },
  {
    title: 'Discrepancy Detection',
    description: 'See how PIVT automatically catches errors that would cause wire failures or compliance issues.',
    component: DiscrepancyDetectionStep,
  },
  {
    title: 'Resolution Workflow',
    description: 'Resolve discrepancies with full justification, creating an immutable audit trail.',
    component: ResolutionWorkflowStep,
  },
  {
    title: 'Verification Dashboard',
    description: 'Review recipient verification status and ensure all parties are ready for payment.',
    component: VerificationDashboardStep,
  },
  {
    title: 'Ready to Execute',
    description: 'Generate wire instructions and see how much time PIVT saved you.',
    component: ReadyToExecuteStep,
  },
];

export function LiveDemo() {
  const navigate = useNavigate();
  const { 
    currentStep, 
    startDemo, 
    startedAt, 
    setDeal,
    documents,
    discrepancies,
  } = useDemoStore();

  // Initialize demo on mount
  useEffect(() => {
    if (!startedAt) {
      startDemo();
      // Load Project ATLAS (OpenAI/SentinelOps) deal data
      const { deal } = getOpenAIDemoData();
      setDeal(deal);
    }
  }, [startedAt, startDemo, setDeal]);

  const currentConfig = STEP_CONFIG[currentStep - 1];
  const StepComponent = currentConfig.component;

  // Determine if user can proceed to next step
  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return documents.length > 0;
      case 2:
        return discrepancies.length > 0;
      case 3:
        return true; // Can always proceed from resolution
      case 4:
        return true; // Can always proceed from verification
      case 5:
        return false; // Final step
      default:
        return true;
    }
  };

  return (
    <DemoShell
      stepTitle={currentConfig.title}
      stepDescription={currentConfig.description}
      canProceed={canProceed()}
    >
      <StepComponent />
    </DemoShell>
  );
}

export default LiveDemo;
