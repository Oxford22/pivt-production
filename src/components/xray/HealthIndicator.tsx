/**
 * HealthIndicator Component
 * 
 * Simplified health visualization - bar + label or dots.
 * Replaces the noisy 10-dot system with cleaner alternatives.
 * 
 * Score → Label → Color mapping:
 * 80-100 → Strong   → #059669 (emerald)
 * 60-79  → Good     → #10B981 (green)
 * 40-59  → Fair     → #F59E0B (amber)
 * 20-39  → Weak     → #F97316 (orange)
 * 0-19   → Critical → #DC2626 (red)
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { getHealthLevel, getHealthLabel, getHealthColor, colors } from '@/styles/design-system';

// ============================================================================
// TYPES
// ============================================================================

export interface HealthIndicatorProps {
  score: number; // 0-100
  variant?: 'bar' | 'dots' | 'badge' | 'minimal';
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  showScore?: boolean;
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export function HealthIndicator({
  score,
  variant = 'bar',
  size = 'md',
  showLabel = true,
  showScore = true,
  className,
}: HealthIndicatorProps) {
  const level = getHealthLevel(score);
  const label = getHealthLabel(score);
  const color = getHealthColor(score);
  
  // Size configurations
  const sizes = {
    sm: {
      barHeight: '3px',
      fontSize: '11px',
      scoreFontSize: '12px',
      dotSize: '5px',
      dotGap: '2px',
      badgePadding: '2px 6px',
    },
    md: {
      barHeight: '4px',
      fontSize: '13px',
      scoreFontSize: '14px',
      dotSize: '6px',
      dotGap: '3px',
      badgePadding: '4px 8px',
    },
    lg: {
      barHeight: '6px',
      fontSize: '14px',
      scoreFontSize: '16px',
      dotSize: '8px',
      dotGap: '4px',
      badgePadding: '6px 12px',
    },
  };
  
  const sizeConfig = sizes[size];
  
  // ============================================================================
  // BAR VARIANT
  // ============================================================================
  if (variant === 'bar') {
    return (
      <div className={cn('w-full', className)}>
        {/* Label and Score */}
        {(showLabel || showScore) && (
          <div className="flex items-center justify-between mb-1">
            {showLabel && (
              <span 
                className="font-medium"
                style={{ fontSize: sizeConfig.fontSize, color }}
              >
                {label}
              </span>
            )}
            {showScore && (
              <span 
                className="font-mono font-medium text-gray-900"
                style={{ fontSize: sizeConfig.scoreFontSize }}
              >
                {score}
              </span>
            )}
          </div>
        )}
        
        {/* Bar */}
        <div 
          className="w-full bg-gray-200 rounded-full overflow-hidden"
          style={{ height: sizeConfig.barHeight }}
        >
          <div 
            className="h-full rounded-full transition-all duration-500"
            style={{ 
              width: `${score}%`,
              backgroundColor: color,
            }}
          />
        </div>
      </div>
    );
  }
  
  // ============================================================================
  // DOTS VARIANT (Simplified - 5 dots instead of 10)
  // ============================================================================
  if (variant === 'dots') {
    const filledDots = Math.round(score / 20); // 0-5 dots
    
    return (
      <div className={cn('flex items-center', className)}>
        <div 
          className="flex items-center"
          style={{ gap: sizeConfig.dotGap }}
        >
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="rounded-full transition-colors duration-300"
              style={{
                width: sizeConfig.dotSize,
                height: sizeConfig.dotSize,
                backgroundColor: i < filledDots ? color : colors.border,
              }}
            />
          ))}
        </div>
        
        {showScore && (
          <span 
            className="ml-2 font-mono font-medium text-gray-900"
            style={{ fontSize: sizeConfig.scoreFontSize }}
          >
            {score}
          </span>
        )}
      </div>
    );
  }
  
  // ============================================================================
  // BADGE VARIANT
  // ============================================================================
  if (variant === 'badge') {
    const bgColors: Record<string, string> = {
      strong: colors.status.positiveLight,
      good: '#D1FAE5',
      fair: colors.status.warningLight,
      weak: '#FFEDD5',
      critical: colors.status.negativeLight,
    };
    
    return (
      <div 
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full font-medium',
          className
        )}
        style={{
          padding: sizeConfig.badgePadding,
          backgroundColor: bgColors[level],
          color,
          fontSize: sizeConfig.fontSize,
        }}
      >
        {/* Dot indicator */}
        <div 
          className="rounded-full"
          style={{
            width: sizeConfig.dotSize,
            height: sizeConfig.dotSize,
            backgroundColor: color,
          }}
        />
        
        {showLabel && <span>{label}</span>}
        {showScore && <span className="font-mono">{score}</span>}
      </div>
    );
  }
  
  // ============================================================================
  // MINIMAL VARIANT (Just the score with color)
  // ============================================================================
  if (variant === 'minimal') {
    return (
      <span 
        className={cn('font-mono font-medium', className)}
        style={{ color, fontSize: sizeConfig.scoreFontSize }}
      >
        {score}
      </span>
    );
  }
  
  return null;
}

// ============================================================================
// HEALTH SCORE BREAKDOWN
// ============================================================================

interface HealthBreakdownItem {
  label: string;
  score: number;
  weight: number;
}

interface HealthScoreBreakdownProps {
  items: HealthBreakdownItem[];
  totalScore: number;
  className?: string;
}

export function HealthScoreBreakdown({
  items,
  totalScore,
  className,
}: HealthScoreBreakdownProps) {
  return (
    <div className={cn('space-y-4', className)}>
      {/* Overall Score */}
      <div className="p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">Overall Health</span>
          <HealthIndicator score={totalScore} variant="badge" size="md" />
        </div>
        <HealthIndicator score={totalScore} variant="bar" size="lg" showLabel={false} showScore={false} />
      </div>
      
      {/* Breakdown */}
      <div className="space-y-3">
        {items.map((item, index) => (
          <div key={index} className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-gray-600">{item.label}</span>
                <span className="text-xs text-gray-400">{Math.round(item.weight * 100)}%</span>
              </div>
              <HealthIndicator 
                score={item.score} 
                variant="bar" 
                size="sm" 
                showLabel={false} 
                showScore={false} 
              />
            </div>
            <span 
              className="font-mono text-sm font-medium w-8 text-right"
              style={{ color: getHealthColor(item.score) }}
            >
              {item.score}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default HealthIndicator;
