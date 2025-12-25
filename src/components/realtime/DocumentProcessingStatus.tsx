/**
 * DocumentProcessingStatus Component
 * 
 * Shows live processing status for a document as it moves through the pipeline.
 * Displays stages with checkmarks, spinners, and elapsed time.
 */

import React, { useMemo } from 'react';
import { 
  Upload, 
  FileSearch, 
  Database, 
  CheckCircle2, 
  Sparkles,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePipelineState, PipelineStage, StageHistoryEntry } from '@/hooks/usePipelineRealtime';
import { Progress } from '@/components/ui/progress';

interface DocumentProcessingStatusProps {
  documentId: string;
  filename: string;
  className?: string;
}

interface StageConfig {
  key: PipelineStage;
  label: string;
  icon: React.ElementType;
  description: string;
}

const STAGES: StageConfig[] = [
  { key: 'ingested', label: 'Uploaded', icon: Upload, description: 'Document received' },
  { key: 'classified', label: 'Classified', icon: FileSearch, description: 'Document type identified' },
  { key: 'extracted', label: 'Data Extracted', icon: Database, description: 'Information extracted' },
  { key: 'validated', label: 'Cross-Validated', icon: CheckCircle2, description: 'Compared with other documents' },
  { key: 'complete', label: 'Analysis Complete', icon: Sparkles, description: 'Ready for review' },
];

// Map intermediate stages to their display stage
const STAGE_MAP: Record<PipelineStage, PipelineStage> = {
  'ingested': 'ingested',
  'classifying': 'ingested',
  'classified': 'classified',
  'extracting': 'classified',
  'extracted': 'extracted',
  'validating': 'extracted',
  'validated': 'validated',
  'calculating_impact': 'validated',
  'complete': 'complete',
  'failed': 'failed',
};

function formatElapsedTime(startTime: Date): string {
  const elapsed = Math.floor((Date.now() - startTime.getTime()) / 1000);
  if (elapsed < 60) return `${elapsed} sec ago`;
  if (elapsed < 3600) return `${Math.floor(elapsed / 60)} min ago`;
  return `${Math.floor(elapsed / 3600)} hr ago`;
}

function getStageIndex(stage: PipelineStage): number {
  const displayStage = STAGE_MAP[stage];
  return STAGES.findIndex(s => s.key === displayStage);
}

function calculateProgress(currentStage: PipelineStage | null): number {
  if (!currentStage) return 0;
  if (currentStage === 'failed') return 0;
  
  const stageIndex = getStageIndex(currentStage);
  const totalStages = STAGES.length;
  
  // Add partial progress for intermediate stages
  const intermediateStages = ['classifying', 'extracting', 'validating', 'calculating_impact'];
  const isIntermediate = intermediateStages.includes(currentStage);
  
  const baseProgress = ((stageIndex + 1) / totalStages) * 100;
  const partialProgress = isIntermediate ? 10 : 0;
  
  return Math.min(100, baseProgress + partialProgress);
}

export function DocumentProcessingStatus({ 
  documentId, 
  filename,
  className 
}: DocumentProcessingStatusProps) {
  const { currentStage, stageHistory, metadata, error, isLoading } = usePipelineState(documentId);

  const stageTimestamps = useMemo(() => {
    const timestamps: Record<string, Date> = {};
    stageHistory.forEach(entry => {
      const displayStage = STAGE_MAP[entry.stage];
      if (!timestamps[displayStage]) {
        timestamps[displayStage] = entry.timestamp;
      }
    });
    return timestamps;
  }, [stageHistory]);

  const currentDisplayStage = currentStage ? STAGE_MAP[currentStage] : null;
  const currentStageIndex = currentDisplayStage ? getStageIndex(currentDisplayStage) : -1;
  const progress = calculateProgress(currentStage);

  if (isLoading) {
    return (
      <div className={cn("bg-card border rounded-lg p-4", className)}>
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-card border rounded-lg p-4 space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileSearch className="h-5 w-5 text-primary" />
          <span className="font-medium truncate max-w-[200px]" title={filename}>
            {filename}
          </span>
        </div>
        {error && (
          <div className="flex items-center gap-1 text-destructive">
            <AlertCircle className="h-4 w-4" />
            <span className="text-xs">Error</span>
          </div>
        )}
      </div>

      {/* Stages */}
      <div className="space-y-2">
        {STAGES.map((stage, index) => {
          const isComplete = index < currentStageIndex || currentDisplayStage === 'complete';
          const isCurrent = index === currentStageIndex && currentDisplayStage !== 'complete';
          const isPending = index > currentStageIndex;
          const timestamp = stageTimestamps[stage.key];
          const Icon = stage.icon;

          // Check if we're in an intermediate stage
          const intermediateStages: Record<string, PipelineStage> = {
            'ingested': 'classifying',
            'classified': 'extracting',
            'extracted': 'validating',
            'validated': 'calculating_impact',
          };
          const isProcessing = isCurrent && currentStage === intermediateStages[stage.key];

          return (
            <div 
              key={stage.key}
              className={cn(
                "flex items-center gap-3 py-1 transition-all duration-300",
                isPending && "opacity-50"
              )}
            >
              {/* Icon */}
              <div className={cn(
                "flex items-center justify-center w-6 h-6 rounded-full transition-all duration-300",
                isComplete && "bg-green-500/20 text-green-500",
                isCurrent && "bg-primary/20 text-primary",
                isPending && "bg-muted text-muted-foreground"
              )}>
                {isComplete ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : isCurrent ? (
                  isProcessing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  )
                ) : (
                  <div className="h-2 w-2 rounded-full bg-muted-foreground" />
                )}
              </div>

              {/* Label */}
              <div className="flex-1 min-w-0">
                <div className={cn(
                  "text-sm font-medium",
                  isComplete && "text-green-500",
                  isCurrent && "text-primary",
                  isPending && "text-muted-foreground"
                )}>
                  {stage.label}
                  {isCurrent && isProcessing && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      Processing...
                    </span>
                  )}
                  {isComplete && metadata?.document_type && stage.key === 'classified' && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      ({metadata.document_type.replace(/_/g, ' ')})
                    </span>
                  )}
                  {isComplete && metadata?.confidence && stage.key === 'classified' && (
                    <span className="ml-1 text-xs font-normal text-green-500">
                      {Math.round(metadata.confidence * 100)}%
                    </span>
                  )}
                </div>
              </div>

              {/* Timestamp */}
              <div className="text-xs text-muted-foreground">
                {isComplete && timestamp && formatElapsedTime(timestamp)}
                {isCurrent && !isProcessing && 'now'}
                {isCurrent && isProcessing && 'in progress'}
                {isPending && 'pending'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Progress bar */}
      <div className="space-y-1">
        <Progress value={progress} className="h-2" />
        <div className="text-xs text-muted-foreground text-right">
          {Math.round(progress)}%
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="bg-destructive/10 border border-destructive/20 rounded p-2">
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}
    </div>
  );
}

export default DocumentProcessingStatus;
