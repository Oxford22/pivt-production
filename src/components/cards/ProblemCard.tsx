/**
 * ProblemCard Component
 * 
 * Displays problems/discrepancies with red color scheme
 * Features gentle pulsing animation to draw attention
 */

import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, AlertCircle, FileWarning, HelpCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { COLORS, getSeverityColor } from './colors';

export interface ProblemCardProps {
  id: string;
  type: 'discrepancy' | 'missing' | 'verification' | 'error' | 'warning';
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description?: string;
  values?: {
    source1: string;
    value1: string;
    source2: string;
    value2: string;
  };
  isHighlighted?: boolean;
  isFaded?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  showPulse?: boolean;
}

const TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  discrepancy: AlertTriangle,
  missing: HelpCircle,
  verification: FileWarning,
  error: AlertCircle,
  warning: AlertTriangle,
};

export function ProblemCard({
  id,
  type,
  severity,
  title,
  description,
  values,
  isHighlighted = false,
  isFaded = false,
  onClick,
  size = 'md',
  showPulse = true,
}: ProblemCardProps) {
  const TypeIcon = TYPE_ICONS[type] || AlertTriangle;
  const severityColors = getSeverityColor(severity);
  const shouldPulse = showPulse && !isFaded && (severity === 'critical' || severity === 'high');
  
  const sizeClasses = {
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-5',
  };
  
  const textSizes = {
    sm: { title: 'text-sm', desc: 'text-xs' },
    md: { title: 'text-base', desc: 'text-sm' },
    lg: { title: 'text-lg', desc: 'text-base' },
  };
  
  return (
    <motion.button
      onClick={onClick}
      className={cn(
        "w-full rounded-xl border-2 text-left transition-all duration-200",
        "hover:shadow-md hover:scale-[1.02] active:scale-[0.98]",
        isHighlighted && "ring-2 ring-red-500 ring-offset-2",
        sizeClasses[size],
      )}
      style={{
        backgroundColor: COLORS.problemBg,
        borderColor: COLORS.problem,
        opacity: isFaded ? 0.3 : 1,
      }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ 
        opacity: isFaded ? 0.3 : 1, 
        y: 0,
        boxShadow: shouldPulse ? [
          '0 0 0 0 rgba(220, 38, 38, 0)',
          '0 0 0 4px rgba(220, 38, 38, 0.15)',
          '0 0 0 0 rgba(220, 38, 38, 0)',
        ] : 'none',
      }}
      transition={{ 
        duration: 0.3,
        boxShadow: shouldPulse ? { duration: 2, repeat: Infinity, ease: 'easeInOut' } : undefined,
      }}
      disabled={!onClick}
    >
      <div className="flex items-start gap-3">
        <div 
          className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: `${COLORS.problem}20` }}
        >
          <TypeIcon className="w-5 h-5" style={{ color: COLORS.problem }} />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className={cn("font-semibold text-red-800 truncate", textSizes[size].title)}>
            {title}
          </div>
          
          {/* Value comparison for discrepancies */}
          {values && (
            <div className={cn("text-red-700 mt-1", textSizes[size].desc)}>
              <span className="font-mono">{values.value1}</span>
              <span className="mx-1 text-red-400">vs</span>
              <span className="font-mono">{values.value2}</span>
            </div>
          )}
          
          {/* Description for other types */}
          {!values && description && size !== 'sm' && (
            <div className={cn("text-red-600 mt-1 line-clamp-2", textSizes[size].desc)}>
              {description}
            </div>
          )}
          
          {/* Severity badge and action hint */}
          <div className="flex items-center gap-2 mt-2">
            <Badge 
              variant="outline" 
              className={cn(
                "text-xs uppercase",
                (severity === 'critical' || severity === 'high') && "border-red-500 text-red-700 bg-red-50",
                severity === 'medium' && "border-amber-500 text-amber-700 bg-amber-50",
                severity === 'low' && "border-gray-400 text-gray-600 bg-gray-50"
              )}
            >
              {severity}
            </Badge>
            {onClick && (
              <span className="text-xs text-red-600">Tap to fix</span>
            )}
          </div>
        </div>
      </div>
      
      {/* Source documents for larger sizes */}
      {size === 'lg' && values && (
        <div className="mt-3 pt-3 border-t border-red-200 grid grid-cols-2 gap-2">
          <div className="p-2 bg-white rounded border border-red-100">
            <div className="text-xs text-gray-500 mb-0.5">{values.source1}</div>
            <div className="font-semibold text-gray-900 text-sm">{values.value1}</div>
          </div>
          <div className="p-2 bg-white rounded border border-red-100">
            <div className="text-xs text-gray-500 mb-0.5">{values.source2}</div>
            <div className="font-semibold text-gray-900 text-sm">{values.value2}</div>
          </div>
        </div>
      )}
    </motion.button>
  );
}
