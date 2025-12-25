import React from 'react';
import { cn } from '@/lib/utils';

interface StatDisplayProps {
  value: string | number;
  label: string;
  sublabel?: string;
  size?: 'default' | 'large' | 'massive';
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export function StatDisplay({
  value,
  label,
  sublabel,
  size = 'default',
  align = 'left',
  className,
}: StatDisplayProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1",
        align === 'center' && "items-center text-center",
        align === 'right' && "items-end text-right",
        className
      )}
    >
      <span className="label-caps">{label}</span>
      
      <p
        className={cn(
          "tracking-tight font-light tabular-nums",
          size === 'default' && "text-3xl",
          size === 'large' && "stat-large",
          size === 'massive' && "stat-massive"
        )}
      >
        {value}
      </p>
      
      {sublabel && (
        <span className="text-sm text-muted-foreground">{sublabel}</span>
      )}
    </div>
  );
}

interface StatRowProps {
  children: React.ReactNode;
  className?: string;
}

export function StatRow({ children, className }: StatRowProps) {
  return (
    <div className={cn("flex items-end justify-between gap-8", className)}>
      {children}
    </div>
  );
}
