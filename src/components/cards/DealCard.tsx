/**
 * DealCard Component
 * 
 * Displays deal summary with blue color scheme
 * Central focus card showing deal value and progress
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, TrendingUp, AlertTriangle, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COLORS, getPERatingColor, getPERatingLabel } from './colors';
import { formatCurrency } from '@/lib/pivt-ontology/deal-ontology-builder';

export interface DealCardProps {
  id: string;
  name: string;
  value: number;
  currency?: string;
  readyPercentage: number;
  peScore?: number;
  status?: string;
  problemCount?: number;
  isHighlighted?: boolean;
  isFaded?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'compact' | 'hero';
}

export function DealCard({
  id,
  name,
  value,
  currency = 'USD',
  readyPercentage,
  peScore,
  status = 'active',
  problemCount = 0,
  isHighlighted = false,
  isFaded = false,
  onClick,
  size = 'md',
  variant = 'default',
}: DealCardProps) {
  const peColor = peScore ? getPERatingColor(peScore) : COLORS.deal;
  const peLabel = peScore ? getPERatingLabel(peScore) : '';
  
  // Hero variant - large centered card
  if (variant === 'hero') {
    return (
      <motion.div
        onClick={onClick}
        className={cn(
          "max-w-lg mx-auto p-8 rounded-2xl border-2 text-center",
          onClick && "cursor-pointer hover:shadow-lg transition-shadow",
          isHighlighted && "ring-2 ring-blue-500 ring-offset-2",
        )}
        style={{
          backgroundColor: COLORS.dealBg,
          borderColor: COLORS.deal,
          opacity: isFaded ? 0.3 : 1,
        }}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: isFaded ? 0.3 : 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        <h1 className="text-3xl font-bold text-gray-900">{name}</h1>
        <div className="text-5xl font-black mt-2" style={{ color: COLORS.deal }}>
          {formatCurrency(value)}
        </div>
        
        {/* Progress dots */}
        <div className="mt-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="flex">
              {[...Array(10)].map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "w-3 h-3 rounded-full mx-0.5 transition-colors",
                    i < Math.floor(readyPercentage / 10)
                      ? "bg-blue-600"
                      : "bg-gray-200"
                  )}
                />
              ))}
            </div>
            <span className="font-semibold text-gray-700 ml-2">
              {readyPercentage}%
            </span>
          </div>
          <div className="text-sm text-gray-600">Ready to close</div>
        </div>
        
        {/* PE Score and Problems */}
        {(peScore || problemCount > 0) && (
          <div className="mt-6 pt-6 border-t border-blue-200 flex items-center justify-center gap-6">
            {peScore && (
              <div className="text-center">
                <div className="text-2xl font-bold" style={{ color: peColor }}>
                  {peScore}
                </div>
                <div className="text-xs text-gray-500">PE Score ({peLabel})</div>
              </div>
            )}
            {problemCount > 0 && (
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600 flex items-center justify-center gap-1">
                  <AlertTriangle className="w-5 h-5" />
                  {problemCount}
                </div>
                <div className="text-xs text-gray-500">Issues</div>
              </div>
            )}
            {problemCount === 0 && (
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600 flex items-center justify-center gap-1">
                  <Check className="w-5 h-5" />
                </div>
                <div className="text-xs text-gray-500">No Issues</div>
              </div>
            )}
          </div>
        )}
      </motion.div>
    );
  }
  
  // Compact variant - minimal info
  if (variant === 'compact') {
    return (
      <motion.button
        onClick={onClick}
        className={cn(
          "w-full p-3 rounded-lg border-2 text-left transition-all duration-200",
          "hover:shadow-md hover:scale-[1.01] active:scale-[0.99]",
          isHighlighted && "ring-2 ring-blue-500 ring-offset-2",
        )}
        style={{
          backgroundColor: COLORS.dealBg,
          borderColor: COLORS.deal,
          opacity: isFaded ? 0.3 : 1,
        }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: isFaded ? 0.3 : 1, y: 0 }}
        transition={{ duration: 0.3 }}
        disabled={!onClick}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4" style={{ color: COLORS.deal }} />
            <span className="font-semibold text-gray-900 truncate">{name}</span>
          </div>
          <span className="font-bold" style={{ color: COLORS.deal }}>
            {formatCurrency(value)}
          </span>
        </div>
      </motion.button>
    );
  }
  
  // Default variant
  const sizeClasses = {
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-5',
  };
  
  return (
    <motion.button
      onClick={onClick}
      className={cn(
        "w-full rounded-xl border-2 text-left transition-all duration-200",
        "hover:shadow-md hover:scale-[1.02] active:scale-[0.98]",
        isHighlighted && "ring-2 ring-blue-500 ring-offset-2",
        sizeClasses[size],
      )}
      style={{
        backgroundColor: COLORS.dealBg,
        borderColor: COLORS.deal,
        opacity: isFaded ? 0.3 : 1,
      }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: isFaded ? 0.3 : 1, y: 0 }}
      transition={{ duration: 0.3 }}
      disabled={!onClick}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-gray-900 truncate">{name}</div>
          <div className="text-2xl font-bold mt-1" style={{ color: COLORS.deal }}>
            {formatCurrency(value)}
          </div>
        </div>
        
        {peScore && (
          <div 
            className="w-12 h-12 rounded-full flex flex-col items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${peColor}20` }}
          >
            <span className="text-lg font-bold" style={{ color: peColor }}>
              {peScore}
            </span>
          </div>
        )}
      </div>
      
      {/* Progress bar */}
      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
          <span>Progress</span>
          <span className="font-semibold">{readyPercentage}%</span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: COLORS.deal }}
            initial={{ width: 0 }}
            animate={{ width: `${readyPercentage}%` }}
            transition={{ duration: 0.5, delay: 0.2 }}
          />
        </div>
      </div>
      
      {/* Status indicators */}
      {(problemCount > 0 || size === 'lg') && (
        <div className="mt-3 pt-3 border-t border-blue-200 flex items-center justify-between">
          <span className="text-xs text-gray-500 capitalize">{status}</span>
          {problemCount > 0 ? (
            <span className="text-xs font-medium text-red-600 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              {problemCount} issues
            </span>
          ) : (
            <span className="text-xs font-medium text-green-600 flex items-center gap-1">
              <Check className="w-3 h-3" />
              No issues
            </span>
          )}
        </div>
      )}
    </motion.button>
  );
}
