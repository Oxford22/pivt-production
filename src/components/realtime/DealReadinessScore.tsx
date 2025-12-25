/**
 * DealReadinessScore Component
 * 
 * A prominent gauge/score that updates in real-time as the pipeline processes.
 * Shows animated score changes with color transitions.
 */

import React, { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useDealMetrics } from '@/hooks/usePipelineRealtime';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  CheckCircle,
  AlertTriangle,
  Clock,
  Users,
  DollarSign,
  Loader2
} from 'lucide-react';

interface DealReadinessScoreProps {
  dealId: string;
  className?: string;
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-500';
  if (score >= 60) return 'text-yellow-500';
  return 'text-red-500';
}

function getScoreBg(score: number): string {
  if (score >= 80) return 'from-green-500/20 to-green-500/5';
  if (score >= 60) return 'from-yellow-500/20 to-yellow-500/5';
  return 'from-red-500/20 to-red-500/5';
}

function getScoreRing(score: number): string {
  if (score >= 80) return 'stroke-green-500';
  if (score >= 60) return 'stroke-yellow-500';
  return 'stroke-red-500';
}

function getScoreStatus(score: number): { label: string; icon: React.ElementType } {
  if (score >= 80) return { label: 'Ready', icon: CheckCircle };
  if (score >= 60) return { label: 'Almost Ready', icon: AlertTriangle };
  return { label: 'Needs Attention', icon: AlertTriangle };
}

interface AnimatedNumberProps {
  value: number;
  duration?: number;
}

function AnimatedNumber({ value, duration = 500 }: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const previousValue = useRef(value);

  useEffect(() => {
    const startValue = previousValue.current;
    const endValue = value;
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease out cubic
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentValue = Math.round(startValue + (endValue - startValue) * easeOut);
      
      setDisplayValue(currentValue);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
    previousValue.current = value;
  }, [value, duration]);

  return <>{displayValue}</>;
}

interface CircularProgressProps {
  value: number;
  size?: number;
  strokeWidth?: number;
}

function CircularProgress({ value, size = 120, strokeWidth = 8 }: CircularProgressProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (value / 100) * circumference;

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      {/* Background circle */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className="text-muted/30"
      />
      {/* Progress circle */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        className={cn("transition-all duration-700 ease-out", getScoreRing(value))}
      />
    </svg>
  );
}

export function DealReadinessScore({ dealId, className }: DealReadinessScoreProps) {
  const { metrics, previousScore, scoreChange, isLoading } = useDealMetrics(dealId);
  const [showChange, setShowChange] = useState(false);

  // Show score change animation
  useEffect(() => {
    if (scoreChange !== 0) {
      setShowChange(true);
      const timer = setTimeout(() => setShowChange(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [scoreChange]);

  if (isLoading) {
    return (
      <div className={cn("bg-card border rounded-lg p-6", className)}>
        <div className="flex items-center justify-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className={cn("bg-card border rounded-lg p-6", className)}>
        <div className="text-center py-8 text-muted-foreground">
          <p className="text-sm">No deal data available</p>
        </div>
      </div>
    );
  }

  const score = metrics.readiness_score || 0;
  const status = getScoreStatus(score);
  const StatusIcon = status.icon;

  return (
    <div className={cn(
      "bg-gradient-to-b rounded-lg p-6 border transition-all duration-500",
      getScoreBg(score),
      className
    )}>
      {/* Header */}
      <div className="text-center mb-4">
        <h3 className="font-semibold text-lg">Deal Readiness</h3>
        {metrics.name && (
          <p className="text-sm text-muted-foreground truncate">{metrics.name}</p>
        )}
      </div>

      {/* Gauge */}
      <div className="relative flex items-center justify-center mb-4">
        <CircularProgress value={score} size={140} strokeWidth={10} />
        
        {/* Score in center */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn("text-4xl font-bold tabular-nums", getScoreColor(score))}>
            <AnimatedNumber value={score} />
          </span>
          <div className={cn("flex items-center gap-1 text-sm", getScoreColor(score))}>
            <StatusIcon className="h-4 w-4" />
            <span>{status.label}</span>
          </div>
        </div>
      </div>

      {/* Score change indicator */}
      {showChange && scoreChange !== 0 && (
        <div className={cn(
          "text-center mb-4 transition-all duration-300",
          showChange ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
        )}>
          <div className={cn(
            "inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm",
            scoreChange > 0 ? "bg-green-500/20 text-green-500" : "bg-red-500/20 text-red-500"
          )}>
            {scoreChange > 0 ? (
              <TrendingUp className="h-4 w-4" />
            ) : (
              <TrendingDown className="h-4 w-4" />
            )}
            <span>
              {scoreChange > 0 ? '+' : ''}{scoreChange} from {previousScore}
            </span>
          </div>
        </div>
      )}

      {/* Metrics */}
      <div className="space-y-2 text-sm">
        {/* Discrepancies */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-muted-foreground">
            <AlertTriangle className="h-4 w-4" />
            <span>Open discrepancies</span>
          </div>
          <span className={cn(
            "font-medium",
            metrics.open_discrepancies_count > 0 ? "text-yellow-500" : "text-green-500"
          )}>
            {metrics.open_discrepancies_count || 0}
          </span>
        </div>

        {/* Financial risk */}
        {metrics.total_financial_risk > 0 && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-muted-foreground">
              <DollarSign className="h-4 w-4" />
              <span>Financial risk</span>
            </div>
            <span className="font-medium text-red-500">
              ${(metrics.total_financial_risk / 1000).toFixed(0)}K
            </span>
          </div>
        )}

        {/* Estimated delay */}
        {metrics.estimated_delay_days > 0 && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Est. delay</span>
            </div>
            <span className="font-medium text-yellow-500">
              {metrics.estimated_delay_days.toFixed(1)} days
            </span>
          </div>
        )}

        {/* Last analysis */}
        {metrics.last_analysis_at && (
          <div className="flex items-center justify-between pt-2 border-t border-border/50">
            <span className="text-xs text-muted-foreground">Last updated</span>
            <span className="text-xs text-muted-foreground">
              {new Date(metrics.last_analysis_at).toLocaleTimeString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default DealReadinessScore;
