import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SimulateCallButtonProps {
  onClick: () => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export function SimulateCallButton({ onClick, isLoading, disabled }: SimulateCallButtonProps) {
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled || isLoading}
      whileHover={!disabled && !isLoading ? { scale: 1.02 } : {}}
      whileTap={!disabled && !isLoading ? { scale: 0.98 } : {}}
      className={cn(
        "relative w-full h-14 rounded-2xl font-medium text-base",
        "bg-gradient-to-r from-primary to-primary/80",
        "text-primary-foreground",
        "shadow-lg shadow-primary/20",
        "transition-all duration-300",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        isLoading && "shimmer-alive"
      )}
    >
      <span className="flex items-center justify-center gap-2">
        {isLoading ? (
          <motion.span
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            Calculating Pro-Rata...
          </motion.span>
        ) : (
          <>
            <Sparkles className="w-5 h-5" />
            Calculate Pro-Rata Split
          </>
        )}
      </span>
    </motion.button>
  );
}
