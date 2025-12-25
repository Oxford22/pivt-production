import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface RiskScoreGaugeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export function RiskScoreGauge({ score, size = 'md', showLabel = true, className }: RiskScoreGaugeProps) {
  const normalizedScore = Math.max(0, Math.min(100, score));
  
  const getRiskLevel = () => {
    if (normalizedScore <= 25) return { level: 'Low', color: 'text-emerald-500', bgColor: 'bg-emerald-500' };
    if (normalizedScore <= 50) return { level: 'Medium', color: 'text-amber-500', bgColor: 'bg-amber-500' };
    if (normalizedScore <= 75) return { level: 'High', color: 'text-orange-500', bgColor: 'bg-orange-500' };
    return { level: 'Critical', color: 'text-destructive', bgColor: 'bg-destructive' };
  };

  const { level, color, bgColor } = getRiskLevel();

  const sizeClasses = {
    sm: { container: 'w-16 h-16', text: 'text-lg', label: 'text-[10px]' },
    md: { container: 'w-24 h-24', text: 'text-2xl', label: 'text-xs' },
    lg: { container: 'w-32 h-32', text: 'text-3xl', label: 'text-sm' },
  };

  const { container, text, label } = sizeClasses[size];
  const strokeWidth = size === 'sm' ? 4 : size === 'md' ? 6 : 8;
  const radius = size === 'sm' ? 28 : size === 'md' ? 42 : 56;
  const circumference = 2 * Math.PI * radius;
  const progress = ((100 - normalizedScore) / 100) * circumference;

  return (
    <div className={cn('relative flex items-center justify-center', container, className)}>
      <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
        {/* Background circle */}
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/20"
        />
        {/* Progress circle */}
        <motion.circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={color}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: progress }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>
      
      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className={cn('font-bold', text, color)}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.3 }}
        >
          {normalizedScore}
        </motion.span>
        {showLabel && (
          <span className={cn('font-medium uppercase tracking-wider', label, color)}>
            {level}
          </span>
        )}
      </div>
    </div>
  );
}
