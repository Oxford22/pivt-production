import React, { useState, useMemo } from 'react';
import { UptimeMetric, statusUtils } from '@/hooks/useStatusPage';

interface UptimeGraphProps {
  metrics: UptimeMetric[];
  days?: number;
  componentId?: string;
}

interface DayData {
  date: string;
  status: 'operational' | 'degraded' | 'partial_outage' | 'major_outage' | 'no_data';
  uptime_pct: number;
  avg_latency_ms: number;
}

export const UptimeGraph: React.FC<UptimeGraphProps> = ({ 
  metrics, 
  days = 90,
  componentId 
}) => {
  const [hoveredDay, setHoveredDay] = useState<DayData | null>(null);
  const [hoverPosition, setHoverPosition] = useState({ x: 0, y: 0 });

  // Process metrics into daily data
  const dailyData = useMemo(() => {
    const today = new Date();
    const result: DayData[] = [];
    
    // Create a map of date -> metrics
    const metricsMap = new Map<string, UptimeMetric[]>();
    metrics.forEach(m => {
      const date = m.date.split('T')[0];
      if (!metricsMap.has(date)) {
        metricsMap.set(date, []);
      }
      metricsMap.get(date)!.push(m);
    });

    // Generate data for each day
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayMetrics = metricsMap.get(dateStr);
      
      if (!dayMetrics || dayMetrics.length === 0) {
        result.push({
          date: dateStr,
          status: 'no_data',
          uptime_pct: 100,
          avg_latency_ms: 0
        });
      } else {
        // Calculate average uptime and latency for the day
        const avgUptime = dayMetrics.reduce((sum, m) => sum + m.uptime_pct, 0) / dayMetrics.length;
        const avgLatency = dayMetrics.reduce((sum, m) => sum + m.avg_latency_ms, 0) / dayMetrics.length;
        
        // Determine status based on uptime
        let status: DayData['status'] = 'operational';
        if (avgUptime < 95) {
          status = 'major_outage';
        } else if (avgUptime < 99) {
          status = 'partial_outage';
        } else if (avgUptime < 99.9) {
          status = 'degraded';
        }
        
        result.push({
          date: dateStr,
          status,
          uptime_pct: avgUptime,
          avg_latency_ms: avgLatency
        });
      }
    }
    
    return result;
  }, [metrics, days]);

  // Calculate overall uptime
  const overallUptime = useMemo(() => {
    const validDays = dailyData.filter(d => d.status !== 'no_data');
    if (validDays.length === 0) return 100;
    return validDays.reduce((sum, d) => sum + d.uptime_pct, 0) / validDays.length;
  }, [dailyData]);

  const handleMouseEnter = (day: DayData, event: React.MouseEvent) => {
    setHoveredDay(day);
    const rect = event.currentTarget.getBoundingClientRect();
    setHoverPosition({
      x: rect.left + rect.width / 2,
      y: rect.top - 10
    });
  };

  const getBarColor = (status: DayData['status']) => {
    switch (status) {
      case 'operational':
        return 'bg-green-500';
      case 'degraded':
        return 'bg-yellow-500';
      case 'partial_outage':
        return 'bg-orange-500';
      case 'major_outage':
        return 'bg-red-500';
      case 'no_data':
        return 'bg-gray-300';
      default:
        return 'bg-gray-300';
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
    });
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">
          {days}-Day Uptime
        </h2>
        <div className="text-right">
          <span className="text-2xl font-bold text-gray-900">
            {overallUptime.toFixed(2)}%
          </span>
          <span className="text-sm text-gray-500 ml-1">average</span>
        </div>
      </div>
      
      {/* Uptime bars */}
      <div className="relative">
        <div className="flex gap-0.5">
          {dailyData.map((day, index) => (
            <div
              key={day.date}
              className={`h-10 flex-1 min-w-[2px] max-w-[8px] rounded-sm ${getBarColor(day.status)} 
                hover:opacity-80 cursor-pointer transition-opacity`}
              onMouseEnter={(e) => handleMouseEnter(day, e)}
              onMouseLeave={() => setHoveredDay(null)}
            />
          ))}
        </div>
        
        {/* Tooltip */}
        {hoveredDay && (
          <div 
            className="fixed z-50 bg-gray-900 text-white text-xs rounded-lg px-3 py-2 shadow-lg pointer-events-none"
            style={{
              left: `${hoverPosition.x}px`,
              top: `${hoverPosition.y}px`,
              transform: 'translate(-50%, -100%)'
            }}
          >
            <div className="font-medium mb-1">{formatDate(hoveredDay.date)}</div>
            <div className="space-y-0.5">
              <div>Uptime: {hoveredDay.uptime_pct.toFixed(2)}%</div>
              {hoveredDay.avg_latency_ms > 0 && (
                <div>Avg Latency: {statusUtils.formatLatency(hoveredDay.avg_latency_ms)}</div>
              )}
            </div>
            <div 
              className="absolute left-1/2 bottom-0 transform -translate-x-1/2 translate-y-full"
              style={{
                borderLeft: '6px solid transparent',
                borderRight: '6px solid transparent',
                borderTop: '6px solid #111827'
              }}
            />
          </div>
        )}
      </div>
      
      {/* Date labels */}
      <div className="flex justify-between text-xs text-gray-500 mt-2">
        <span>{formatDate(dailyData[0]?.date || '')}</span>
        <span>Today</span>
      </div>
      
      {/* Legend */}
      <div className="mt-4 flex items-center gap-6 text-sm flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-green-500" />
          <span className="text-gray-600">Operational (≥99.9%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-yellow-500" />
          <span className="text-gray-600">Degraded (99-99.9%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-orange-500" />
          <span className="text-gray-600">Partial Outage (95-99%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-red-500" />
          <span className="text-gray-600">Major Outage (&lt;95%)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-gray-300" />
          <span className="text-gray-600">No Data</span>
        </div>
      </div>
    </div>
  );
};

export default UptimeGraph;
