/**
 * DataQualityGauge Component
 * Shows overall data quality score with breakdown
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

// =============================================================================
// TYPES
// =============================================================================

export interface DataQualityGaugeProps {
  quality: number;
  completeness: number;
  verification?: number;
  crossReference?: number;
  className?: string;
  showCard?: boolean;
}

// =============================================================================
// COMPONENT
// =============================================================================

export function DataQualityGauge({
  quality,
  completeness,
  verification = 100,
  crossReference = 100,
  className,
  showCard = true,
}: DataQualityGaugeProps) {
  const getQualityLabel = (score: number): string => {
    if (score >= 95) return 'Excellent';
    if (score >= 85) return 'Good';
    if (score >= 70) return 'Needs Attention';
    return 'Critical';
  };

  const getQualityColor = (score: number): string => {
    if (score >= 95) return '#10b981'; // emerald
    if (score >= 85) return '#3b82f6'; // blue
    if (score >= 70) return '#f59e0b'; // amber
    return '#ef4444'; // red
  };

  const metrics = [
    { label: 'Completeness', value: completeness },
    { label: 'Verification', value: verification },
    { label: 'Cross-Reference', value: crossReference },
  ];

  // SVG Gauge
  const GaugeSVG = () => {
    const size = 140;
    const strokeWidth = 12;
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * Math.PI; // Half circle
    const progress = (quality / 100) * circumference;
    const color = getQualityColor(quality);

    return (
      <svg width={size} height={size / 2 + 20} viewBox={`0 0 ${size} ${size / 2 + 20}`}>
        {/* Background arc */}
        <path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {/* Progress arc */}
        <path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${progress} ${circumference}`}
          style={{ transition: 'stroke-dasharray 0.5s ease' }}
        />
        {/* Center text */}
        <text
          x={size / 2}
          y={size / 2 - 5}
          textAnchor="middle"
          className="text-3xl font-black"
          fill="#000"
        >
          {Math.round(quality)}%
        </text>
        <text
          x={size / 2}
          y={size / 2 + 15}
          textAnchor="middle"
          className="text-xs font-bold uppercase tracking-wider"
          fill="#6b7280"
        >
          Quality
        </text>
      </svg>
    );
  };

  const content = (
    <div className="flex gap-6">
      {/* Gauge */}
      <div className="flex flex-col items-center">
        <GaugeSVG />
        <div 
          className="mt-2 px-3 py-1 rounded-full text-xs font-bold text-white"
          style={{ backgroundColor: getQualityColor(quality) }}
        >
          {getQualityLabel(quality)}
        </div>
      </div>

      {/* Metrics */}
      <div className="flex-1 space-y-3">
        {metrics.map((metric) => (
          <div key={metric.label}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-bold text-gray-700">{metric.label}</span>
              <span className="text-sm font-black text-black">{Math.round(metric.value)}%</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${metric.value}%`,
                  backgroundColor: getQualityColor(metric.value),
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if (!showCard) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Card className={cn("border-2 border-black", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-black">Data Quality</CardTitle>
      </CardHeader>
      <CardContent>
        {content}
      </CardContent>
    </Card>
  );
}

export default DataQualityGauge;
