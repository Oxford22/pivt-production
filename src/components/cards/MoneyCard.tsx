/**
 * MoneyCard Component
 * 
 * Displays payment/money information with gold/amber color scheme
 * Shows amount, recipient, and payment status
 */

import React from 'react';
import { motion } from 'framer-motion';
import { DollarSign, Check, Clock, X, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COLORS } from './colors';
import { formatCurrency } from '@/lib/pivt-ontology/deal-ontology-builder';

export interface MoneyCardProps {
  id: string;
  label: string;
  amount: number;
  recipient?: string;
  status: string;
  tier?: number;
  currency?: string;
  isHighlighted?: boolean;
  isFaded?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  showTier?: boolean;
}

const STATUS_CONFIG: Record<string, { 
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  color: string;
  bgColor: string;
}> = {
  paid: { icon: Check, label: 'Paid', color: COLORS.success, bgColor: COLORS.successBg },
  completed: { icon: Check, label: 'Paid', color: COLORS.success, bgColor: COLORS.successBg },
  pending: { icon: Clock, label: 'Pending', color: COLORS.warning, bgColor: COLORS.warningBg },
  processing: { icon: Clock, label: 'Processing', color: COLORS.warning, bgColor: COLORS.warningBg },
  blocked: { icon: X, label: 'Blocked', color: COLORS.error, bgColor: COLORS.errorBg },
  failed: { icon: AlertCircle, label: 'Failed', color: COLORS.error, bgColor: COLORS.errorBg },
};

export function MoneyCard({
  id,
  label,
  amount,
  recipient,
  status,
  tier,
  currency = 'USD',
  isHighlighted = false,
  isFaded = false,
  onClick,
  size = 'md',
  showTier = true,
}: MoneyCardProps) {
  const statusConfig = STATUS_CONFIG[status.toLowerCase()] || STATUS_CONFIG.pending;
  const StatusIcon = statusConfig.icon;
  const isBlocked = status.toLowerCase() === 'blocked' || status.toLowerCase() === 'failed';
  
  const sizeClasses = {
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-5',
  };
  
  const textSizes = {
    sm: { name: 'text-sm', amount: 'text-lg', meta: 'text-xs' },
    md: { name: 'text-base', amount: 'text-xl', meta: 'text-sm' },
    lg: { name: 'text-lg', amount: 'text-2xl', meta: 'text-base' },
  };
  
  return (
    <motion.button
      onClick={onClick}
      className={cn(
        "w-full rounded-xl border-2 text-left transition-all duration-200",
        "hover:shadow-md hover:scale-[1.02] active:scale-[0.98]",
        isHighlighted && "ring-2 ring-amber-500 ring-offset-2",
        sizeClasses[size],
      )}
      style={{
        backgroundColor: isBlocked ? COLORS.problemBg : COLORS.moneyBg,
        borderColor: isBlocked ? COLORS.error : 
                     (status === 'paid' || status === 'completed') ? COLORS.money : COLORS.border,
        opacity: isFaded ? 0.3 : 1,
      }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: isFaded ? 0.3 : 1, y: 0 }}
      transition={{ duration: 0.3 }}
      disabled={!onClick}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className={cn("font-semibold text-gray-900 truncate", textSizes[size].name)}>
            {recipient || label}
          </div>
          <div 
            className={cn("font-bold mt-1", textSizes[size].amount)}
            style={{ color: isBlocked ? COLORS.error : COLORS.money }}
          >
            {formatCurrency(amount)}
          </div>
        </div>
        
        {showTier && tier && (
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${COLORS.money}20` }}
          >
            <span className="text-sm font-bold" style={{ color: COLORS.money }}>
              T{tier}
            </span>
          </div>
        )}
      </div>
      
      {/* Status indicator */}
      <div className="flex items-center gap-2 mt-3">
        <div 
          className="flex items-center gap-1.5 px-2 py-1 rounded-full"
          style={{ backgroundColor: statusConfig.bgColor }}
        >
          <StatusIcon className="w-3 h-3" style={{ color: statusConfig.color }} />
          <span 
            className="text-xs font-medium"
            style={{ color: statusConfig.color }}
          >
            {statusConfig.label}
          </span>
        </div>
        
        {label !== recipient && recipient && (
          <span className="text-xs text-gray-500 truncate">
            {label}
          </span>
        )}
      </div>
      
      {/* Additional details for larger sizes */}
      {size === 'lg' && (
        <div className="mt-3 pt-3 border-t border-gray-200 grid grid-cols-2 gap-2 text-xs">
          {tier && (
            <div>
              <span className="text-gray-500">Waterfall Tier</span>
              <span className="font-medium text-gray-900 ml-2">Tier {tier}</span>
            </div>
          )}
          <div>
            <span className="text-gray-500">Currency</span>
            <span className="font-medium text-gray-900 ml-2">{currency}</span>
          </div>
        </div>
      )}
    </motion.button>
  );
}
