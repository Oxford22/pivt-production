import React from 'react';
import { cn } from '@/lib/utils';

interface BentoCardProps {
  children: React.ReactNode;
  className?: string;
  size?: 'default' | 'large' | 'wide';
  hover?: boolean;
}

export function BentoCard({ 
  children, 
  className, 
  size = 'default',
  hover = true 
}: BentoCardProps) {
  return (
    <div
      className={cn(
        "glass-card-ive p-6 flex flex-col",
        size === 'default' && "min-h-[160px]",
        size === 'large' && "min-h-[240px]",
        size === 'wide' && "min-h-[160px] col-span-2",
        hover && "hover-lift",
        className
      )}
    >
      {children}
    </div>
  );
}

interface BentoStatProps {
  value: string | number;
  label: string;
  sublabel?: string;
  trend?: {
    value: string;
    positive?: boolean;
  };
  className?: string;
}

export function BentoStat({ value, label, sublabel, trend, className }: BentoStatProps) {
  return (
    <div className={cn("flex flex-col justify-between h-full", className)}>
      <div>
        <span className="label-caps">{label}</span>
        {sublabel && (
          <span className="label-caps-sm block mt-0.5 opacity-60">{sublabel}</span>
        )}
      </div>
      
      <div className="mt-auto">
        <p className="stat-massive tracking-tight">{value}</p>
        
        {trend && (
          <div className={cn(
            "mt-2 text-sm font-medium",
            trend.positive ? "text-success" : "text-destructive"
          )}>
            {trend.positive ? "↑" : "↓"} {trend.value}
          </div>
        )}
      </div>
    </div>
  );
}

interface BentoGridProps {
  children: React.ReactNode;
  columns?: 2 | 3 | 4;
  className?: string;
}

export function BentoGrid({ children, columns = 3, className }: BentoGridProps) {
  return (
    <div
      className={cn(
        "grid gap-4",
        columns === 2 && "grid-cols-1 md:grid-cols-2",
        columns === 3 && "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
        columns === 4 && "grid-cols-1 md:grid-cols-2 lg:grid-cols-4",
        className
      )}
    >
      {children}
    </div>
  );
}
