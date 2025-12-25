import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { ArrowRight, Check, Lock, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SlideToExecuteProps {
  onExecute: () => void | Promise<void>;
  label?: string;
  executedLabel?: string;
  amount?: string;
  disabled?: boolean;
  className?: string;
  variant?: 'default' | 'destructive';
}

export function SlideToExecute({
  onExecute,
  label = "Slide to Execute Wire",
  executedLabel = "Wire Executed",
  amount,
  disabled = false,
  className,
  variant = 'default',
}: SlideToExecuteProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isExecuted, setIsExecuted] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [showRipple, setShowRipple] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  
  const x = useMotionValue(0);
  const [trackWidth, setTrackWidth] = useState(0);
  const knobWidth = 56;
  const maxX = trackWidth - knobWidth - 8; // 8px padding
  
  // Calculate fill percentage
  const fillWidth = useTransform(x, [0, maxX], [0, 100]);
  
  // Update track width on mount and resize
  useEffect(() => {
    const updateWidth = () => {
      if (trackRef.current) {
        setTrackWidth(trackRef.current.offsetWidth);
      }
    };
    
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);
  
  const handleDragEnd = useCallback(async () => {
    setIsDragging(false);
    const currentX = x.get();
    const threshold = maxX * 0.95;
    
    if (currentX >= threshold && !isExecuted && !disabled) {
      // Snap to end
      x.set(maxX);
      setIsExecuting(true);
      
      try {
        await onExecute();
        setIsExecuted(true);
        setShowRipple(true);
        
        // Hide ripple after animation
        setTimeout(() => setShowRipple(false), 1000);
      } catch (error) {
        // Reset on error
        x.set(0);
        setIsExecuting(false);
      }
    } else {
      // Spring back to start
      x.set(0);
    }
  }, [x, maxX, isExecuted, disabled, onExecute]);
  
  const gradientColors = variant === 'destructive' 
    ? 'from-destructive to-destructive/80'
    : 'from-safety-orange to-orange-400';

  return (
    <>
      {/* Ripple confirmation overlay */}
      <AnimatePresence>
        {showRipple && (
          <div className="ripple-container">
            <motion.div
              className="ripple"
              initial={{ scale: 0, opacity: 0.8 }}
              animate={{ scale: 4, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1, ease: "easeOut" }}
              style={{
                left: '50%',
                top: '50%',
                width: '100vmax',
                height: '100vmax',
                marginLeft: '-50vmax',
                marginTop: '-50vmax',
                background: `radial-gradient(circle, hsl(var(--verified-green) / 0.2), transparent 70%)`,
              }}
            />
          </div>
        )}
      </AnimatePresence>

      <div className={cn("w-full", className)}>
        {/* Amount display above slider */}
        {amount && (
          <div className="text-center mb-4">
            <span className="label-caps text-muted-foreground">Total Wire Amount</span>
            <p className="stat-large mt-1">{amount}</p>
          </div>
        )}
        
        {/* The track */}
        <div
          ref={trackRef}
          className={cn(
            "slide-track relative select-none",
            disabled && "opacity-50 cursor-not-allowed",
            isExecuted && "bg-gradient-to-r from-success/10 to-success/5"
          )}
        >
          {/* Fill gradient */}
          <motion.div
            className={cn(
              "slide-track-fill",
              isExecuted ? "bg-gradient-to-r from-success to-success/80" : `bg-gradient-to-r ${gradientColors}`
            )}
            style={{ width: useTransform(fillWidth, v => `${v}%`) }}
          />
          
          {/* Center label */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <AnimatePresence mode="wait">
              {isExecuted ? (
                <motion.div
                  key="executed"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-2 text-success font-medium"
                >
                  <Check className="w-5 h-5" />
                  <span>{executedLabel}</span>
                </motion.div>
              ) : isExecuting ? (
                <motion.div
                  key="executing"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-2 text-muted-foreground"
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-5 h-5 border-2 border-current border-t-transparent rounded-full"
                  />
                  <span>Executing...</span>
                </motion.div>
              ) : (
                <motion.div
                  key="label"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isDragging ? 0.5 : 1 }}
                  className="flex items-center gap-2 text-muted-foreground font-medium"
                >
                  <span>{label}</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* The draggable knob */}
          <motion.div
            ref={knobRef}
            className={cn(
              "slide-knob",
              isExecuted && "slide-knob-executed",
              isDragging && "scale-105"
            )}
            style={{ x, left: 4 }}
            drag={!disabled && !isExecuted && !isExecuting ? "x" : false}
            dragConstraints={{ left: 0, right: maxX }}
            dragElastic={0.05}
            dragMomentum={false}
            onDragStart={() => setIsDragging(true)}
            onDragEnd={handleDragEnd}
            whileTap={{ scale: disabled ? 1 : 1.05 }}
            animate={isExecuted ? { scale: [1, 0.95, 1] } : {}}
            transition={{ duration: 0.2 }}
          >
            {isExecuted ? (
              <Check className="w-6 h-6 text-white" />
            ) : isExecuting ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-6 h-6 border-2 border-muted-foreground border-t-transparent rounded-full"
              />
            ) : (
              <motion.div
                animate={{ x: isDragging ? 0 : [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              >
                <ArrowRight className="w-6 h-6 text-muted-foreground" />
              </motion.div>
            )}
          </motion.div>
        </div>
        
        {/* Security badge below */}
        <div className="flex items-center justify-center gap-2 mt-4">
          <Lock className="w-3 h-3 text-muted-foreground" />
          <span className="label-caps-sm">Dual-signature verified • AES-256 encrypted</span>
        </div>
      </div>
    </>
  );
}

// Compact variant for inline use
export function SlideToConfirm({
  onConfirm,
  label = "Slide to Confirm",
  confirmedLabel = "Confirmed",
  disabled = false,
  className,
}: {
  onConfirm: () => void | Promise<void>;
  label?: string;
  confirmedLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [progress, setProgress] = useState(0);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!trackRef.current || disabled || isConfirmed) return;
    
    const rect = trackRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const newProgress = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setProgress(newProgress);
  }, [disabled, isConfirmed]);
  
  const handleMouseLeave = useCallback(() => {
    if (!isConfirmed) setProgress(0);
  }, [isConfirmed]);
  
  const handleClick = useCallback(async () => {
    if (progress >= 95 && !isConfirmed && !disabled) {
      setIsConfirmed(true);
      await onConfirm();
    }
  }, [progress, isConfirmed, disabled, onConfirm]);
  
  return (
    <div
      ref={trackRef}
      className={cn(
        "relative h-10 rounded-full bg-secondary overflow-hidden cursor-pointer select-none",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
    >
      <motion.div
        className={cn(
          "absolute inset-y-0 left-0 rounded-full",
          isConfirmed ? "bg-success" : "bg-accent"
        )}
        animate={{ width: `${isConfirmed ? 100 : progress}%` }}
        transition={{ duration: 0.1 }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={cn(
          "text-sm font-medium transition-colors",
          progress > 50 || isConfirmed ? "text-white" : "text-muted-foreground"
        )}>
          {isConfirmed ? confirmedLabel : label}
        </span>
      </div>
    </div>
  );
}
