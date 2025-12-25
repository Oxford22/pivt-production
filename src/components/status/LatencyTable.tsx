import React from 'react';
import { 
  Server,
  Database,
  Cpu,
  FileText,
  CreditCard,
  Shield,
  Zap,
  Globe,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react';
import { SystemComponent, statusUtils } from '@/hooks/useStatusPage';

interface LatencyTableProps {
  components: SystemComponent[];
  showTrend?: boolean;
}

// Icon mapping
const getComponentIcon = (id: string): React.ReactNode => {
  const icons: Record<string, React.ReactNode> = {
    api: <Server className="w-4 h-4" />,
    database: <Database className="w-4 h-4" />,
    ai_services: <Cpu className="w-4 h-4" />,
    document_processing: <FileText className="w-4 h-4" />,
    payments: <CreditCard className="w-4 h-4" />,
    webhooks: <Zap className="w-4 h-4" />,
    authentication: <Shield className="w-4 h-4" />,
    cdn: <Globe className="w-4 h-4" />
  };
  return icons[id] || <Server className="w-4 h-4" />;
};

const LatencyCell: React.FC<{ 
  latency: number | null; 
  threshold?: { warning: number; critical: number };
}> = ({ latency, threshold = { warning: 500, critical: 2000 } }) => {
  if (latency === null) {
    return <span className="text-gray-400 font-mono">—</span>;
  }

  const colorClass = statusUtils.getLatencyColor(latency);
  const formatted = statusUtils.formatLatency(latency);

  return (
    <span className={`font-mono ${colorClass}`}>
      {formatted}
    </span>
  );
};

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const colors = statusUtils.getStatusColors(status);
  const label = statusUtils.getStatusLabel(status);
  
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colors.light} ${colors.text}`}>
      {label}
    </span>
  );
};

const TrendIndicator: React.FC<{ 
  current: number | null; 
  previous: number | null;
}> = ({ current, previous }) => {
  if (current === null || previous === null) {
    return <Minus className="w-4 h-4 text-gray-400" />;
  }

  const diff = ((current - previous) / previous) * 100;
  
  if (Math.abs(diff) < 5) {
    return <Minus className="w-4 h-4 text-gray-400" />;
  }
  
  if (diff > 0) {
    // Latency increased (bad)
    return (
      <div className="flex items-center text-red-500">
        <TrendingUp className="w-4 h-4" />
        <span className="text-xs ml-1">+{diff.toFixed(0)}%</span>
      </div>
    );
  }
  
  // Latency decreased (good)
  return (
    <div className="flex items-center text-green-500">
      <TrendingDown className="w-4 h-4" />
      <span className="text-xs ml-1">{diff.toFixed(0)}%</span>
    </div>
  );
};

export const LatencyTable: React.FC<LatencyTableProps> = ({ 
  components,
  showTrend = false 
}) => {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Latency Overview</h2>
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
              <th className="pb-3 font-medium">Component</th>
              <th className="pb-3 font-medium text-right">Current</th>
              <th className="pb-3 font-medium text-right">P50</th>
              <th className="pb-3 font-medium text-right">P95</th>
              <th className="pb-3 font-medium text-right">P99</th>
              {showTrend && <th className="pb-3 font-medium text-right">Trend</th>}
              <th className="pb-3 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {components.map(component => (
              <tr key={component.id} className="hover:bg-gray-50">
                <td className="py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">
                      {getComponentIcon(component.id)}
                    </span>
                    <span className="font-medium text-gray-900">{component.name}</span>
                  </div>
                </td>
                <td className="py-3 text-right">
                  <LatencyCell latency={component.latency_ms} />
                </td>
                <td className="py-3 text-right">
                  <LatencyCell latency={component.latency_p50_ms} />
                </td>
                <td className="py-3 text-right">
                  <LatencyCell latency={component.latency_p95_ms} />
                </td>
                <td className="py-3 text-right">
                  <LatencyCell latency={component.latency_p99_ms} />
                </td>
                {showTrend && (
                  <td className="py-3 text-right">
                    <TrendIndicator 
                      current={component.latency_ms} 
                      previous={component.latency_p50_ms} 
                    />
                  </td>
                )}
                <td className="py-3 text-right">
                  <StatusBadge status={component.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* Latency thresholds legend */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <p className="text-xs text-gray-500 mb-2">Latency Thresholds:</p>
        <div className="flex items-center gap-6 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            <span className="text-gray-600">Good (&lt;100ms)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-yellow-500" />
            <span className="text-gray-600">Warning (100-500ms)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-orange-500" />
            <span className="text-gray-600">Slow (500ms-2s)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-gray-600">Critical (&gt;2s)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LatencyTable;
