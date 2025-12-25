/**
 * Loading State Components
 * 
 * Consistent loading states for every async operation:
 * - Skeleton loaders for content
 * - Spinner overlays for actions
 * - Progress indicators for multi-step processes
 */

import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// Full page loading overlay
export const LoadingOverlay: React.FC<{
  message?: string;
  className?: string;
}> = ({ message = 'Loading...', className }) => (
  <div className={cn(
    'fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm',
    className
  )}>
    <div className="flex flex-col items-center gap-4">
      <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
      <p className="text-slate-300 text-lg">{message}</p>
    </div>
  </div>
);

// Inline loading spinner
export const LoadingSpinner: React.FC<{
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ size = 'md', className }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  };

  return (
    <Loader2 className={cn(
      'animate-spin text-blue-500',
      sizeClasses[size],
      className
    )} />
  );
};

// Skeleton card for deal/recipient cards
export const SkeletonCard: React.FC<{
  className?: string;
}> = ({ className }) => (
  <div className={cn(
    'bg-slate-800/50 border border-slate-700 rounded-lg p-4 animate-pulse',
    className
  )}>
    <div className="flex items-start justify-between mb-4">
      <div className="space-y-2">
        <div className="h-5 w-40 bg-slate-700 rounded" />
        <div className="h-4 w-24 bg-slate-700/50 rounded" />
      </div>
      <div className="h-6 w-20 bg-slate-700 rounded-full" />
    </div>
    <div className="space-y-2">
      <div className="h-4 w-full bg-slate-700/50 rounded" />
      <div className="h-4 w-3/4 bg-slate-700/50 rounded" />
    </div>
  </div>
);

// Skeleton row for tables/lists
export const SkeletonRow: React.FC<{
  columns?: number;
  className?: string;
}> = ({ columns = 4, className }) => (
  <div className={cn(
    'flex items-center gap-4 p-4 border-b border-slate-700/50 animate-pulse',
    className
  )}>
    {Array.from({ length: columns }).map((_, i) => (
      <div
        key={i}
        className="h-4 bg-slate-700/50 rounded"
        style={{ width: `${Math.random() * 30 + 15}%` }}
      />
    ))}
  </div>
);

// Skeleton list
export const SkeletonList: React.FC<{
  rows?: number;
  columns?: number;
  className?: string;
}> = ({ rows = 5, columns = 4, className }) => (
  <div className={cn('space-y-0', className)}>
    {Array.from({ length: rows }).map((_, i) => (
      <SkeletonRow key={i} columns={columns} />
    ))}
  </div>
);

// Processing indicator with stages
export const ProcessingIndicator: React.FC<{
  stages: { label: string; status: 'pending' | 'active' | 'complete' }[];
  className?: string;
}> = ({ stages, className }) => (
  <div className={cn('space-y-3', className)}>
    {stages.map((stage, i) => (
      <div key={i} className="flex items-center gap-3">
        {stage.status === 'complete' ? (
          <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        ) : stage.status === 'active' ? (
          <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
        ) : (
          <div className="w-5 h-5 rounded-full border-2 border-slate-600" />
        )}
        <span className={cn(
          'text-sm',
          stage.status === 'complete' ? 'text-green-400' :
          stage.status === 'active' ? 'text-white' :
          'text-slate-500'
        )}>
          {stage.label}
        </span>
      </div>
    ))}
  </div>
);

// Progress bar with percentage
export const ProgressBar: React.FC<{
  progress: number;
  label?: string;
  showPercentage?: boolean;
  className?: string;
}> = ({ progress, label, showPercentage = true, className }) => (
  <div className={cn('space-y-2', className)}>
    {(label || showPercentage) && (
      <div className="flex justify-between text-sm">
        {label && <span className="text-slate-400">{label}</span>}
        {showPercentage && <span className="text-slate-300">{Math.round(progress)}%</span>}
      </div>
    )}
    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
      <div
        className="h-full bg-blue-500 rounded-full transition-all duration-300"
        style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
      />
    </div>
  </div>
);

// Empty state
export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ icon, title, description, action, className }) => (
  <div className={cn(
    'flex flex-col items-center justify-center py-12 px-4 text-center',
    className
  )}>
    {icon && (
      <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4 text-slate-400">
        {icon}
      </div>
    )}
    <h3 className="text-lg font-medium text-white mb-2">{title}</h3>
    {description && (
      <p className="text-sm text-slate-400 max-w-sm mb-4">{description}</p>
    )}
    {action}
  </div>
);

// Error state
export const ErrorState: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}> = ({ title = 'Something went wrong', message, onRetry, className }) => (
  <div className={cn(
    'flex flex-col items-center justify-center py-12 px-4 text-center',
    className
  )}>
    <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
      <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    </div>
    <h3 className="text-lg font-medium text-white mb-2">{title}</h3>
    <p className="text-sm text-slate-400 max-w-sm mb-4">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm transition-colors"
      >
        Try Again
      </button>
    )}
  </div>
);

// Shimmer effect for loading content
export const Shimmer: React.FC<{
  width?: string;
  height?: string;
  className?: string;
}> = ({ width = '100%', height = '1rem', className }) => (
  <div
    className={cn(
      'bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 bg-[length:200%_100%] animate-shimmer rounded',
      className
    )}
    style={{ width, height }}
  />
);

// Add shimmer animation to tailwind config or use inline keyframes
const shimmerKeyframes = `
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
`;

// Inject shimmer keyframes
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = shimmerKeyframes + `
    .animate-shimmer {
      animation: shimmer 2s infinite linear;
    }
  `;
  document.head.appendChild(style);
}
