/**
 * ObjectDistributionChart Component
 * Shows composition of the ontology by object type
 */

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

// =============================================================================
// TYPES
// =============================================================================

export interface ObjectDistributionChartProps {
  data: Record<string, number>;
  onTypeClick?: (type: string) => void;
  className?: string;
  showCard?: boolean;
}

// =============================================================================
// CONSTANTS
// =============================================================================

const TYPE_COLORS: Record<string, string> = {
  recipient: '#10b981', // emerald
  document: '#6b7280', // gray
  amount: '#3b82f6',   // blue
  party: '#8b5cf6',    // violet
  action: '#f59e0b',   // amber
  payment: '#06b6d4',  // cyan
  discrepancy: '#ef4444', // red
  milestone: '#ec4899', // pink
  deal: '#000000',     // black
};

const TYPE_LABELS: Record<string, string> = {
  recipient: 'Recipients',
  document: 'Documents',
  amount: 'Amounts',
  party: 'Parties',
  action: 'Actions',
  payment: 'Payments',
  discrepancy: 'Discrepancies',
  milestone: 'Milestones',
  deal: 'Deals',
};

// =============================================================================
// COMPONENT
// =============================================================================

export function ObjectDistributionChart({
  data,
  onTypeClick,
  className,
  showCard = true,
}: ObjectDistributionChartProps) {
  // Transform data for chart
  const chartData = Object.entries(data)
    .map(([type, count]) => ({
      type,
      label: TYPE_LABELS[type] || type,
      count,
      color: TYPE_COLORS[type] || '#6b7280',
    }))
    .sort((a, b) => b.count - a.count);

  const total = chartData.reduce((sum, item) => sum + item.count, 0);

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      const percentage = ((item.count / total) * 100).toFixed(1);
      return (
        <div className="bg-white border-2 border-black p-3 shadow-lg">
          <p className="font-black text-black">{item.label}</p>
          <p className="text-sm font-bold">
            {item.count.toLocaleString()} objects ({percentage}%)
          </p>
        </div>
      );
    }
    return null;
  };

  const content = (
    <div className="space-y-4">
      {/* Chart */}
      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 0, right: 30, left: 80, bottom: 0 }}
          >
            <XAxis type="number" hide />
            <YAxis 
              type="category" 
              dataKey="label" 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fontWeight: 700, fill: '#000' }}
              width={75}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
            <Bar 
              dataKey="count" 
              radius={[0, 4, 4, 0]}
              onClick={(data) => onTypeClick?.(data.type)}
              style={{ cursor: onTypeClick ? 'pointer' : 'default' }}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend with counts */}
      <div className="grid grid-cols-2 gap-2 text-sm">
        {chartData.slice(0, 6).map((item) => (
          <div 
            key={item.type}
            className={cn(
              "flex items-center gap-2 p-2 rounded-lg",
              onTypeClick && "cursor-pointer hover:bg-gray-100"
            )}
            onClick={() => onTypeClick?.(item.type)}
          >
            <div 
              className="w-3 h-3 rounded-sm flex-shrink-0"
              style={{ backgroundColor: item.color }}
            />
            <span className="font-medium text-gray-700 truncate">{item.label}</span>
            <span className="font-bold text-black ml-auto">{item.count}</span>
          </div>
        ))}
      </div>

      {/* Total */}
      <div className="pt-2 border-t-2 border-gray-200">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-gray-500 uppercase tracking-wider">Total Objects</span>
          <span className="text-2xl font-black text-black">{total.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );

  if (!showCard) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Card className={cn("border-2 border-black", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-black">Object Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        {content}
      </CardContent>
    </Card>
  );
}

export default ObjectDistributionChart;
