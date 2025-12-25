/**
 * PartyCard Component
 * 
 * Displays party information with purple color scheme
 * Used for: Buyers, Sellers, Advisors, Lenders, Shareholders
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Check, User, Building2, Briefcase, Landmark, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COLORS } from './colors';

export interface PartyCardProps {
  id: string;
  name: string;
  role: string;
  verified?: boolean;
  kycComplete?: boolean;
  isHighlighted?: boolean;
  isFaded?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

const ROLE_LABELS: Record<string, string> = {
  buyer: 'Buyer',
  seller: 'Seller',
  target: 'Target',
  advisor: 'Advisor',
  lender: 'Lender',
  shareholder: 'Shareholder',
  investor: 'Investor',
  escrow_agent: 'Escrow Agent',
  legal_counsel: 'Legal Counsel',
};

const ROLE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  buyer: Building2,
  seller: Building2,
  target: Building2,
  advisor: Briefcase,
  lender: Landmark,
  shareholder: User,
  investor: Users,
  escrow_agent: Landmark,
  legal_counsel: Briefcase,
};

export function PartyCard({
  id,
  name,
  role,
  verified = false,
  kycComplete = false,
  isHighlighted = false,
  isFaded = false,
  onClick,
  size = 'md',
  showIcon = true,
}: PartyCardProps) {
  const RoleIcon = ROLE_ICONS[role] || User;
  const roleLabel = ROLE_LABELS[role] || role;
  
  const sizeClasses = {
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-5',
  };
  
  const textSizes = {
    sm: { name: 'text-sm', role: 'text-xs' },
    md: { name: 'text-base', role: 'text-sm' },
    lg: { name: 'text-lg', role: 'text-base' },
  };
  
  return (
    <motion.button
      onClick={onClick}
      className={cn(
        "w-full rounded-xl border-2 text-left transition-all duration-200",
        "hover:shadow-md hover:scale-[1.02] active:scale-[0.98]",
        isHighlighted && "ring-2 ring-purple-500 ring-offset-2",
        sizeClasses[size],
      )}
      style={{
        backgroundColor: COLORS.partyBg,
        borderColor: verified ? COLORS.party : COLORS.border,
        opacity: isFaded ? 0.3 : 1,
      }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: isFaded ? 0.3 : 1, y: 0 }}
      transition={{ duration: 0.3 }}
      disabled={!onClick}
    >
      <div className="flex items-center justify-between gap-3">
        {showIcon && (
          <div 
            className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${COLORS.party}20` }}
          >
            <RoleIcon className="w-5 h-5" style={{ color: COLORS.party }} />
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          <div className={cn("font-semibold text-gray-900 truncate", textSizes[size].name)}>
            {name}
          </div>
          <div className={cn("text-gray-600", textSizes[size].role)}>
            {roleLabel}
          </div>
        </div>
        
        <div className="flex-shrink-0">
          {verified ? (
            <div 
              className="w-6 h-6 rounded-full flex items-center justify-center"
              style={{ backgroundColor: COLORS.party }}
            >
              <Check className="w-4 h-4 text-white" />
            </div>
          ) : (
            <div className="w-6 h-6 rounded-full border-2 border-gray-300" />
          )}
        </div>
      </div>
      
      {/* KYC Status indicator for larger sizes */}
      {size === 'lg' && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">KYC Status</span>
            <span className={cn(
              "font-medium",
              kycComplete ? "text-green-600" : "text-amber-600"
            )}>
              {kycComplete ? 'Complete' : 'Pending'}
            </span>
          </div>
        </div>
      )}
    </motion.button>
  );
}
