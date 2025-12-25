/**
 * DocumentCard Component
 * 
 * Displays document information with green color scheme
 * Shows extraction confidence and field count
 */

import React from 'react';
import { motion } from 'framer-motion';
import { FileText, FileSpreadsheet, FileCheck, FileClock, FileWarning } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COLORS, getConfidenceColor } from './colors';

export interface DocumentCardProps {
  id: string;
  name: string;
  type: string;
  confidence: number;
  fieldsExtracted: number;
  status: string;
  isHighlighted?: boolean;
  isFaded?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  showProgress?: boolean;
}

const DOC_TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  cim: FileText,
  spa: FileText,
  cap_table: FileSpreadsheet,
  financials: FileSpreadsheet,
  loi: FileText,
  nda: FileText,
  default: FileText,
};

const STATUS_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  complete: FileCheck,
  processing: FileClock,
  review: FileWarning,
  error: FileWarning,
};

export function DocumentCard({
  id,
  name,
  type,
  confidence,
  fieldsExtracted,
  status,
  isHighlighted = false,
  isFaded = false,
  onClick,
  size = 'md',
  showProgress = true,
}: DocumentCardProps) {
  const DocIcon = DOC_TYPE_ICONS[type.toLowerCase().replace(/\s+/g, '_')] || DOC_TYPE_ICONS.default;
  const confidenceColor = getConfidenceColor(confidence);
  
  const sizeClasses = {
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-5',
  };
  
  const textSizes = {
    sm: { name: 'text-sm', meta: 'text-xs' },
    md: { name: 'text-base', meta: 'text-sm' },
    lg: { name: 'text-lg', meta: 'text-base' },
  };
  
  return (
    <motion.button
      onClick={onClick}
      className={cn(
        "w-full rounded-xl border-2 text-left transition-all duration-200",
        "hover:shadow-md hover:scale-[1.02] active:scale-[0.98]",
        isHighlighted && "ring-2 ring-green-500 ring-offset-2",
        sizeClasses[size],
      )}
      style={{
        backgroundColor: COLORS.documentBg,
        borderColor: status === 'complete' ? COLORS.document : COLORS.border,
        opacity: isFaded ? 0.3 : 1,
      }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: isFaded ? 0.3 : 1, y: 0 }}
      transition={{ duration: 0.3 }}
      disabled={!onClick}
    >
      <div className="flex items-start gap-3">
        <div 
          className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: `${COLORS.document}20` }}
        >
          <DocIcon className="w-5 h-5" style={{ color: COLORS.document }} />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className={cn("font-semibold text-gray-900 truncate", textSizes[size].name)}>
            {name}
          </div>
          <div className={cn("text-gray-600 capitalize", textSizes[size].meta)}>
            {type}
          </div>
        </div>
      </div>
      
      {showProgress && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
            <span style={{ color: confidenceColor }} className="font-semibold">
              {confidence}% confidence
            </span>
            <span>{fieldsExtracted} fields</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: confidenceColor }}
              initial={{ width: 0 }}
              animate={{ width: `${confidence}%` }}
              transition={{ duration: 0.5, delay: 0.2 }}
            />
          </div>
        </div>
      )}
      
      {/* Status badge for larger sizes */}
      {size === 'lg' && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Status</span>
            <span className={cn(
              "text-xs font-medium px-2 py-0.5 rounded-full capitalize",
              status === 'complete' && "bg-green-100 text-green-700",
              status === 'processing' && "bg-amber-100 text-amber-700",
              status === 'review' && "bg-red-100 text-red-700",
            )}>
              {status}
            </span>
          </div>
        </div>
      )}
    </motion.button>
  );
}
